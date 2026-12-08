"use client"
import { useRouter } from "next/navigation"
import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import "../../css/common.css"

export default function Register() {
  const [message, setMessage] = useState("")
  const [isHsuStudent, setIsHsuStudent] = useState<"yes" | "no" | "">("")
  const [isHsuStaff, setIsHsuStaff] = useState<"yes" | "no" | "">("")
  const [isHsuStudentorStaff, setIsHsuStafforstudent] = useState<"student" | "staff" | "neither">("neither")
  const [redirectSeconds, setRedirectSeconds] = useState<number | null>(null)
  const router = useRouter()

  useEffect(() => {
    if (redirectSeconds === null) return

    const timer = window.setTimeout(() => {
      if (redirectSeconds === 1) {
        router.replace("/Login")
      } else {
        setRedirectSeconds(redirectSeconds - 1)
      }
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [redirectSeconds, router])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const username = String(formData.get("username") ?? "").trim()
    const password = String(formData.get("password") ?? "")
    const studentStatus = isHsuStudent
    const staffStatus = isHsuStaff
    const entranceyrs = Number(formData.get("entrance_year"))
    const Programname = String(formData.get("programme")?? "").trim().toUpperCase()
    const studentId = String(formData.get("student_id") ?? "").trim().toUpperCase()
    const staffNumber = String(formData.get("staff_number") ?? "").trim()
    const valid = /^(?:(?:BBA|BA|BSC|BSOCSC)-[A-Z0-9]+(?:-[A-Z0-9]+)*|BTB-TB)$/;
    if (!username || !password) {
      setMessage("Enter your username and password.")
      return
    }
    
    if (isHsuStudentorStaff == "student" && !valid.test(Programname) ){
      setMessage("Enter a valid programme code, such as BSC-AC. If you are from BTB then BTB-TB.")
      return
    }
    if (new TextEncoder().encode(password).length > 72) {
      setMessage("Password must be 72 bytes or fewer.")
      return
    }
    if (isHsuStudentorStaff == "student" && entranceyrs !== 1 && entranceyrs !== 2 && entranceyrs !== 3 && entranceyrs !== 4){
      setMessage("return a vaild year 1-4")
      return
    }

  
    if (isHsuStudentorStaff === "student" && !/^S\d{6}$/.test(studentId)) {
      setMessage("Student number must be S followed by exactly 6 digits (for example, S123456).")
      return
    }
   
    if (isHsuStudentorStaff === "staff" && !staffNumber) {
      setMessage("Enter your HSU staff number.")
      return
    }
 

    const payload = {
      username,
      password,
      isHsuStudent: studentStatus === "yes",
      isHsuStaff: staffStatus === "yes",
      studentId: studentStatus === "yes" ? studentId : null,
      entranceYear: String(formData.get("entrance_year") ?? "") || null,
      programme: String(formData.get("programme") ?? "") || null,
      staffNumber: staffStatus === "yes" ? staffNumber : null,
      heardAbout: String(formData.get("heard_about") ?? "") || null,
    }

    setMessage("Submitting registration...")
    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        if (response.status === 409) {
          setMessage("That username is already registered. Choose another username.")
          return
        }
        if (response.status === 400) {
          setMessage("Check your registration details and try again.")
          return
        }
        setMessage(`Registration failed (HTTP ${response.status}). Please contact HSU Registry.`)
        return
      }

      setMessage("")
      setRedirectSeconds(3)
    } catch {
      setMessage("Could not connect to the registration service. Please try again.")
    }
  }

  return (
    <div className="login-page">
      <form
        className="mx-auto mt-8 flex w-fit flex-col gap-4"
        onSubmit={handleSubmit}
        onReset={() => {
          setMessage("")
          setIsHsuStudent("")
          setIsHsuStaff("")
          setRedirectSeconds(null)
        }}
      >
        <label className="flex flex-col gap-1">
          <span>Username</span>
          <input
            className="login-input slide-in"
            name="username"
            type="text"
            autoComplete="username"
            required
          />
        </label>
        <label className="flex flex-col gap-1">
          <span>Password:</span>
          <input
            className="login-input slide-in"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            />
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend>Are you a HSU student or Staff?</legend>
          <div className="flex gap-4">
            <label className="flex items-center gap-1">
              <input
                name="isHsuStudentorStaff"
                type="radio"
                value="yes"
                required
                checked={isHsuStudent === "yes" && isHsuStaff === "no"}
                onChange={() => {setIsHsuStudent("yes");
                  setIsHsuStaff("no");
                  setIsHsuStafforstudent("student");
                }}
              />
              Student
            </label>
            <label className="flex items-center gap-1">
              <input
                name="isHsuStudentorStaff"
                type="radio"
                value="no"
                checked={isHsuStaff === "yes" && isHsuStudent === "no"}
                onChange={() => {setIsHsuStaff("yes");
                  setIsHsuStudent("no");
                  setIsHsuStafforstudent("staff");
                }}
              />
              Staff
            </label>
              <label className="flex items-center gap-1">
              <input
                name="isHsuStudentorStaff"
                type="radio"
                value="no"
                checked={isHsuStaff === "no" && isHsuStudent === "no"}
                onChange={() => {setIsHsuStudent("no");
                  setIsHsuStaff("no");
                  setIsHsuStafforstudent("neither");
                }}
              />
              Neither
              </label>
          </div>
        </fieldset>
        {isHsuStaff === "yes" && (
          <label className="flex flex-col gap-1">
            <span>Staff number</span>
            <input
              className="login-input slide-in"
              name="staff_number"
              type="text"
              autoComplete="off"
            />
          </label>
        )}

        {isHsuStudent === "yes" && (
          <>
            <label className="flex flex-col gap-1">
              <span>Student ID</span>
              <input
                className="login-input slide-in"
                name="student_id"
                type="text"
                maxLength={7}
                pattern="[sS][0-9]{6}"
                title="Enter S followed by exactly 6 digits, for example S123456."
                autoCapitalize="characters"
                required
              />
            </label>
            <label className="flex flex-col gap-1">
              <span>Year</span>
              <input
                className="login-input slide-in"
                name="entrance_year"
                type="number"
                title="Enter year 1- 4"
                required
              />
            </label>
            <label className="flex flex-col gap-1">
              <span>Programme</span>
              <input
                className="login-input slide-in"
                name="programme"
                type="text"
                title="Enter with format BBA BA BSC BSOCSC BTB - (your program short form eg.BSC-AC)
                If you are BTB student please enter BTB-TB"
                required
              />
            </label>
          </>
        )}
        <label className="flex flex-col gap-1">
          <span>How did you hear about this application?</span>
          <input
            className="login-input slide-in"
            name="heard_about"
            type="text"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          <button className="rounded bg-blue-600 px-4 py-2 text-white" type="submit">
            Register
          </button>
          <button className="rounded border bg-blue-500 px-4 py-2 text-white" type="reset">
            Reset
          </button>
          <Link className="rounded bg-blue-600 px-4 py-2 text-white" href="/Login">
            Log in
          </Link>
        </div>
        <p aria-live="polite" role="status">
          {redirectSeconds === null
            ? message
            : `Registration successful. Redirecting in ${redirectSeconds} second${redirectSeconds === 1 ? "" : "s"}...`}
        </p>
      </form>
      {/*hidden form, sorry for feeling lazy to restructure the whole api and sql :(  */}
      <form>  
        <input
    type="hidden"
    name="isHsuStudent"
    value={isHsuStudentorStaff === "student" ? "yes" : "no"}
  />
  <input
    type="hidden"
    name="isHsuStaff"
    value={isHsuStudentorStaff === "staff" ? "yes" : "no"}
  /></form>

    </div>
  )
}
