This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## User accounts with XAMPP

Registered accounts are stored in the `user_accounts` table. PHP endpoints connect to MariaDB/MySQL from XAMPP, while the Next.js server fetches account data; database credentials stay in Apache's server environment.

1. In the XAMPP Control Panel, start **MySQL** and **Apache**.
2. In phpMyAdmin, import [`database/user_accounts.sql`]. These creates the `hsu_student_app` database and its `user_accounts` table,then [`database/grades.sql`][`database/social.sql`] in the `hsu_student_app`.
3. In phpMyAdmin's SQL tab, create a restricted database account for the PHP API. Website visitors use the application, not this database account:
## 123 is a temporary password:
   ```sql
   CREATE USER 'common-user'@'127.0.0.1' IDENTIFIED BY '123';

   GRANT SELECT, INSERT ON hsu_student_app.user_accounts TO 'common-user'@'127.0.0.1';
   GRANT SELECT, INSERT, DELETE ON hsu_student_app.calendar_events TO 'common-user'@'127.0.0.1';
   GRANT SELECT, INSERT, DELETE ON hsu_student_app.grades TO 'common-user'@'127.0.0.1';
   GRANT SELECT, INSERT, DELETE ON hsu_student_app.activities TO 'common-user'@'127.0.0.1';
   GRANT SELECT, INSERT, DELETE ON hsu_student_app.activity_registrations TO 'common-user'@'127.0.0.1';
   GRANT SELECT, INSERT, UPDATE ON hsu_student_app.friendships TO 'common-user'@'127.0.0.1';
   GRANT SELECT, INSERT ON hsu_student_app.assignment_references TO 'common-user'@'127.0.0.1';
   ```
   or if you need an admin account:

   ```sql
   CREATE USER 'admin-user'@'127.0.0.1' IDENTIFIED BY 'Ihaveacoolpassword';
   GRANT ALL PRIVILEGES ON hsu_student_app.*
   TO 'admin-user'@'127.0.0.1';
   ```
   change the DB_USER and DB_PASSWORD below to change user.

4. Copy [`php-api/user_accounts.php`](./php-api/user_accounts.php), [`php-api/login.php`](./php-api/login.php), and [`php-api/register.php`](./php-api/register.php) to a directory served by XAMPP Apache.

   ```text
   /Applications/XAMPP/xamppfiles/htdocs/com3102project-api/
   ```

5. In XAMPP Control Panel, open **Apache > Config > httpd.conf** and add these `SetEnv` directives to its server configuration, using your own database password and the same API token you will configure for Next.js:
## 123456 is a test example, change to anything else later:
## 123 is a temporary password:
   ```apache
   SetEnv DB_HOST "127.0.0.1"
   SetEnv DB_PORT "3306"
   SetEnv DB_USER "common-user"
   SetEnv DB_PASSWORD "123"
   SetEnv DB_NAME "hsu_student_app"
   SetEnv STUDENTS_API_TOKEN "123456"
   ```

   Restart Apache after changing its configuration.
6. Create a file named .env.local.
## 123456 is a test example, change to anything else later:

   ```dotenv
   PHP_USER_ACCOUNTS_API_URL=http://localhost/com3102project-api/user_accounts.php
   PHP_LOGIN_API_URL=http://localhost/com3102project-api/login.php
   PHP_REGISTER_API_URL=http://localhost/com3102project-api/register.php
   STUDENTS_API_TOKEN=123456
   SESSION_SECRET=kzKEP51kF4U2tcpbs2zlz8YJQrFDF_3shxBhyWQJ3RY
   ```

   Randomly generate a private session secret by yourself, you can use the ones I generated as an example.

7. Run `npm run build` `npm run start`, then register at [http://localhost:3000/Register](http://localhost:3000/Register) and log in. Open [http://localhost:3000/Students](http://localhost:3000/Students) to view registered user accounts.
** if two line above do not work just run `npm run dev` or add `sudo` in front **

8. To access the database with view of account list, register a staff account in register, click "YES" on radio button of staff and make up a staff number, public can also create a accoutn to view activities.

9. You can go to [localhost/myphpadmin] for altering the SQL.

To access the app from another computer, the Next.js server must be able to reach the PHP API, and PHP/Apache must be able to reach the database. For a public deployment, host the PHP API and database securely; do not expose XAMPP's database port directly to the internet.


## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
