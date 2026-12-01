<?php
/**
 * Social Networking API
 * - Friend suggestions (same programme)
 * - Friend requests / accept
 * - Assignment reference sharing
 */

putenv('DB_HOST=127.0.0.1');
putenv('DB_PORT=3306');
putenv('DB_USER=hsu_admin');
putenv('DB_PASSWORD=admin123');
putenv('DB_NAME=hsu_student_app');
putenv('STUDENTS_API_TOKEN=123456');

function respondJson($status, $body)
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($body);
}

function requiredEnvironmentVariable($name)
{
    $value = getenv($name);
    if ($value === false || $value === '') {
        throw new RuntimeException($name . ' is not configured.');
    }
    return $value;
}

function verifyBearerToken()
{
    $apiToken = getenv('STUDENTS_API_TOKEN');
    $authorization = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if ($authorization === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $name => $value) {
            if (strcasecmp($name, 'Authorization') === 0) {
                $authorization = $value;
                break;
            }
        }
    }

    if (
        $apiToken === false
        || $apiToken === ''
        || !preg_match('/^Bearer\s+(.+)$/i', $authorization, $matches)
        || !hash_equals($apiToken, trim($matches[1]))
    ) {
        respondJson(401, ['error' => 'Unauthorized.']);
        exit;
    }
}

function connectDatabase()
{
    $host = requiredEnvironmentVariable('DB_HOST');
    $database = requiredEnvironmentVariable('DB_NAME');
    $user = requiredEnvironmentVariable('DB_USER');
    $password = getenv('DB_PASSWORD');
    $password = $password === false ? '' : $password;

    $rawPort = getenv('DB_PORT');
    $port = $rawPort === false || $rawPort === '' ? 3306 : filter_var($rawPort, FILTER_VALIDATE_INT);
    if ($port === false || $port < 1 || $port > 65535) {
        throw new RuntimeException('DB_PORT must be a valid TCP port number.');
    }

    return new PDO(
        'mysql:host=' . $host . ';port=' . $port . ';dbname=' . $database . ';charset=utf8mb4',
        $user,
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );
}

verifyBearerToken();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST');
    respondJson(405, ['error' => 'Method not allowed.']);
    exit;
}

try {
    $pdo = connectDatabase();
} catch (RuntimeException $error) {
    error_log($error->getMessage());
    respondJson(500, ['error' => 'Social API is not configured.']);
    exit;
} catch (PDOException $error) {
    error_log('Social DB connection failed: ' . $error->getMessage());
    respondJson(503, ['error' => 'Unable to connect to the database.']);
    exit;
}

if ($method === 'GET') {
    $username = isset($_GET['username']) && is_string($_GET['username']) ? trim($_GET['username']) : '';
    $role = isset($_GET['role']) && is_string($_GET['role']) ? trim($_GET['role']) : 'Public';
    $moduleFilter = isset($_GET['module']) && is_string($_GET['module']) ? trim($_GET['module']) : '';

    try {
        // Current user profile (for programme)
        $myProgramme = null;
        $isStudent = false;
        if ($username !== '') {
            $meStmt = $pdo->prepare(
                'SELECT programme, is_hsu_student FROM user_accounts WHERE username = :username LIMIT 1'
            );
            $meStmt->execute(['username' => $username]);
            $me = $meStmt->fetch();
            if ($me) {
                $myProgramme = $me['programme'];
                $isStudent = (bool) $me['is_hsu_student'];
            }
        }

        // Friend suggestions: same programme, students only, exclude self and existing relations
        $suggestions = [];
        if ($isStudent && $myProgramme) {
            $sugStmt = $pdo->prepare(
                'SELECT u.username, u.student_id, u.programme, u.entrance_year
                 FROM user_accounts u
                 WHERE u.is_hsu_student = 1
                   AND u.programme = :programme
                   AND u.username <> :username
                   AND NOT EXISTS (
                     SELECT 1 FROM friendships f
                     WHERE (f.requester_username = :username2 AND f.addressee_username = u.username)
                        OR (f.requester_username = u.username AND f.addressee_username = :username3)
                   )
                 ORDER BY u.entrance_year DESC, u.username ASC
                 LIMIT 20'
            );
            $sugStmt->execute([
                'programme' => $myProgramme,
                'username' => $username,
                'username2' => $username,
                'username3' => $username,
            ]);
            $suggestions = $sugStmt->fetchAll();
        }

        // Accepted friends
        $friends = [];
        if ($username !== '') {
            $frStmt = $pdo->prepare(
                'SELECT
                    CASE
                      WHEN f.requester_username = :username THEN f.addressee_username
                      ELSE f.requester_username
                    END AS friend_username,
                    u.student_id, u.programme, u.entrance_year, f.updated_at AS friends_since
                 FROM friendships f
                 LEFT JOIN user_accounts u ON u.username = CASE
                      WHEN f.requester_username = :username2 THEN f.addressee_username
                      ELSE f.requester_username
                    END
                 WHERE f.status = \'accepted\'
                   AND (f.requester_username = :username3 OR f.addressee_username = :username4)
                 ORDER BY f.updated_at DESC'
            );
            $frStmt->execute([
                'username' => $username,
                'username2' => $username,
                'username3' => $username,
                'username4' => $username,
            ]);
            $friends = $frStmt->fetchAll();
        }

        // Pending requests received
        $pendingReceived = [];
        if ($username !== '') {
            $prStmt = $pdo->prepare(
                'SELECT f.friendship_id, f.requester_username, u.programme, u.student_id, f.created_at
                 FROM friendships f
                 LEFT JOIN user_accounts u ON u.username = f.requester_username
                 WHERE f.addressee_username = :username AND f.status = \'pending\'
                 ORDER BY f.created_at DESC'
            );
            $prStmt->execute(['username' => $username]);
            $pendingReceived = $prStmt->fetchAll();
        }

        // Assignment references
        $refSql = 'SELECT reference_id, title, module_code, reference_type, url, description, shared_by, created_at
                   FROM assignment_references';
        $params = [];
        if ($moduleFilter !== '') {
            $refSql .= ' WHERE module_code = :module';
            $params['module'] = strtoupper($moduleFilter);
        }
        $refSql .= ' ORDER BY created_at DESC LIMIT 50';
        $refStmt = $pdo->prepare($refSql);
        $refStmt->execute($params);
        $references = $refStmt->fetchAll();

        respondJson(200, [
            'success' => true,
            'myProgramme' => $myProgramme,
            'isStudent' => $isStudent,
            'suggestions' => $suggestions,
            'friends' => $friends,
            'pendingReceived' => $pendingReceived,
            'references' => $references,
        ]);
    } catch (PDOException $error) {
        error_log('Social GET failed: ' . $error->getMessage());
        respondJson(503, ['error' => 'Unable to load social data. Make sure social.sql has been imported.']);
    }
    exit;
}

if ($method === 'POST') {
    $payload = json_decode(file_get_contents('php://input'), true);
    if (!is_array($payload)) {
        respondJson(400, ['error' => 'Invalid JSON request body.']);
        exit;
    }

    $action = isset($payload['action']) && is_string($payload['action']) ? trim($payload['action']) : '';
    $username = isset($payload['username']) && is_string($payload['username']) ? trim($payload['username']) : '';
    $role = isset($payload['role']) && is_string($payload['role']) ? trim($payload['role']) : 'Public';

    if ($username === '') {
        respondJson(401, ['error' => 'You must be logged in.']);
        exit;
    }

    try {
        if ($action === 'request_friend') {
            $target = isset($payload['target_username']) && is_string($payload['target_username'])
                ? trim($payload['target_username']) : '';
            if ($target === '' || $target === $username) {
                respondJson(400, ['error' => 'Invalid target user.']);
                exit;
            }

            // Check target exists and is a student
            $chk = $pdo->prepare('SELECT username, is_hsu_student FROM user_accounts WHERE username = :u LIMIT 1');
            $chk->execute(['u' => $target]);
            $targetUser = $chk->fetch();
            if (!$targetUser || !(bool) $targetUser['is_hsu_student']) {
                respondJson(404, ['error' => 'Student not found.']);
                exit;
            }

            // Check existing relation either direction
            $exist = $pdo->prepare(
                'SELECT friendship_id, status FROM friendships
                 WHERE (requester_username = :a AND addressee_username = :b)
                    OR (requester_username = :b2 AND addressee_username = :a2)
                 LIMIT 1'
            );
            $exist->execute(['a' => $username, 'b' => $target, 'b2' => $target, 'a2' => $username]);
            $existing = $exist->fetch();
            if ($existing) {
                respondJson(409, ['error' => 'A friend request already exists or you are already friends.']);
                exit;
            }

            $ins = $pdo->prepare(
                'INSERT INTO friendships (requester_username, addressee_username, status)
                 VALUES (:req, :add, \'pending\')'
            );
            $ins->execute(['req' => $username, 'add' => $target]);
            respondJson(201, ['success' => true]);
            exit;
        }

        if ($action === 'accept_friend') {
            $friendshipId = isset($payload['friendship_id']) ? filter_var($payload['friendship_id'], FILTER_VALIDATE_INT) : false;
            if ($friendshipId === false || $friendshipId < 1) {
                respondJson(400, ['error' => 'Valid friendship_id required.']);
                exit;
            }
            $upd = $pdo->prepare(
                'UPDATE friendships SET status = \'accepted\'
                 WHERE friendship_id = :id AND addressee_username = :me AND status = \'pending\''
            );
            $upd->execute(['id' => $friendshipId, 'me' => $username]);
            if ($upd->rowCount() === 0) {
                respondJson(404, ['error' => 'Request not found or already handled.']);
                exit;
            }
            respondJson(200, ['success' => true]);
            exit;
        }

        if ($action === 'share_reference') {
            $title = isset($payload['title']) && is_string($payload['title']) ? trim($payload['title']) : '';
            $moduleCode = isset($payload['module_code']) && is_string($payload['module_code']) ? trim($payload['module_code']) : '';
            $refType = isset($payload['reference_type']) && is_string($payload['reference_type']) ? trim($payload['reference_type']) : 'Website';
            $url = isset($payload['url']) && is_string($payload['url']) ? trim($payload['url']) : '';
            $description = isset($payload['description']) && is_string($payload['description']) ? trim($payload['description']) : '';

            $allowedTypes = ['Book', 'Article', 'Website', 'Video', 'Other'];
            if ($title === '' || strlen($title) > 200) {
                respondJson(400, ['error' => 'Title is required (max 200 characters).']);
                exit;
            }
            if (!in_array($refType, $allowedTypes, true)) {
                $refType = 'Website';
            }

            $ins = $pdo->prepare(
                'INSERT INTO assignment_references
                    (title, module_code, reference_type, url, description, shared_by)
                 VALUES
                    (:title, :module, :type, :url, :desc, :by)'
            );
            $ins->execute([
                'title' => $title,
                'module' => $moduleCode !== '' ? strtoupper(substr($moduleCode, 0, 32)) : null,
                'type' => $refType,
                'url' => $url !== '' ? substr($url, 0, 500) : null,
                'desc' => $description !== '' ? $description : null,
                'by' => $username,
            ]);
            respondJson(201, ['success' => true, 'reference_id' => (int) $pdo->lastInsertId()]);
            exit;
        }

        respondJson(400, ['error' => 'Unknown action.']);
    } catch (PDOException $error) {
        error_log('Social POST failed: ' . $error->getMessage());
        respondJson(503, ['error' => 'Unable to complete social action.']);
    }
    exit;
}
