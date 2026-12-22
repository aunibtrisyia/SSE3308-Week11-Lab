
import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = "https://student-api.aunibtrisyia.workers.dev";

const readJsonResponse = async (response) => {
  const responseText = await response.text();

  if (!responseText) {
    return {};
  }

  try {
    return JSON.parse(responseText);
  } catch {
    const preview = responseText.trim().slice(0, 120);

    throw new Error(
      `The API returned a non-JSON response (HTTP ${response.status}). ` +
      `Expected JSON but received: ${preview}. ` +
      "Check the Cloudflare Worker endpoint and its deployment."
    );
  }
};

function App() {
  const [students, setStudents] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [course, setCourse] = useState("");
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activePage, setActivePage] = useState("overview");

  // GET: Load students from Cloudflare D1
  const loadStudents = async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/students`);

      const data = await readJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.error || "Could not load student records.");
      }

      if (!Array.isArray(data)) {
        throw new Error("Unexpected response from the student API.");
      }

      setStudents(data);
      setError("");
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Unable to connect to the student database. Please check your connection."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const totalCourses = useMemo(() => {
    return new Set(
      students
        .map((student) => student.course?.trim().toLowerCase())
        .filter(Boolean)
    ).size;
  }, [students]);

  const filteredStudents = useMemo(() => {
    const term = search.toLowerCase().trim();

    return students.filter((student) =>
      [student.name, student.email, student.course].some((value) =>
        value?.toLowerCase().includes(term)
      )
    );
  }, [students, search]);

  const resetForm = () => {
    setName("");
    setEmail("");
    setCourse("");
    setEditId(null);
  };

  // POST: Add student / PUT: Update student
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!name.trim() || !email.trim() || !course.trim()) {
      setError("Please complete all three fields.");
      return;
    }

    try {
      setSaving(true);

      const url = editId
        ? `${API_URL}/api/students?id=${editId}`
        : `${API_URL}/api/students`;

      const response = await fetch(url, {
        method: editId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          course: course.trim(),
        }),
      });

      const result = await readJsonResponse(response);

      if (!response.ok) {
        throw new Error(result.error || "Unable to save student.");
      }

      const wasEditing = editId !== null;

      resetForm();
      await loadStudents();

      setNotice(
        wasEditing
          ? "Student information updated successfully."
          : "New student registered successfully."
      );
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Unable to connect to the student database."
          : err.message
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (student) => {
    setName(student.name || "");
    setEmail(student.email || "");
    setCourse(student.course || "");
    setEditId(student.id);
    setError("");
    setNotice("");
    setActivePage("add");

    document.getElementById("student-form")?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  // DELETE: Remove student
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student?")) {
      return;
    }

    setError("");
    setNotice("");

    try {
      const response = await fetch(`${API_URL}/api/students?id=${id}`, {
        method: "DELETE",
      });

      const result = await readJsonResponse(response);

      if (!response.ok) {
        throw new Error(result.error || "Unable to delete student.");
      }

      if (editId === id) {
        resetForm();
      }

      await loadStudents();
      setNotice("Student record deleted successfully.");
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Unable to connect to the student database."
          : err.message
      );
    }
  };

  const navigate = (page, target) => {
    setActivePage(page);

    document.getElementById(target)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className="app-layout">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">S</div>
          <div>
            <span className="brand-name">Student Records</span>
            <span className="brand-subtitle">Management portal</span>
          </div>
        </div>

        <div className="nav-heading">WORKSPACE</div>

        <nav className="nav-section">
          <button
            className={`nav-link ${activePage === "overview" ? "active" : ""}`}
            onClick={() => navigate("overview", "overview")}
          >
            <span className="nav-icon">⌂</span>
            Overview
          </button>

          <button
            className={`nav-link ${activePage === "directory" ? "active" : ""}`}
            onClick={() => navigate("directory", "directory")}
          >
            <span className="nav-icon">▤</span>
            Student directory
          </button>

          <button
            className={`nav-link ${activePage === "add" ? "active" : ""}`}
            onClick={() => navigate("add", "student-form")}
          >
            <span className="nav-icon">＋</span>
            Add a student
          </button>
        </nav>

        <div className="sidebar-note">
          <span className="note-label">CAMPUS ADMINISTRATION</span>
          <p>Keeping academic records organised, one student at a time.</p>
        </div>

        <div className="sidebar-footer">
          <div className="profile-mark">A</div>
          <div>
            <strong>Administrator</strong>
            <span>Management portal</span>
          </div>
          <span className="profile-status"></span>
        </div>
      </aside>

      {/* MAIN */}
      <main className="main-content">

        <header className="topbar">
          <div>
            <span className="topbar-label">CAMPUS MANAGEMENT / RECORDS</span>
            <p>Student administration</p>
          </div>

          <div className="topbar-right">
            <span className="today-label">
              STUDENT MANAGEMENT SYSTEM
            </span>
            <div className="topbar-avatar">A</div>
          </div>
        </header>

        {/* OVERVIEW */}
        <section id="overview" className="dashboard-section">

          <div className="welcome-banner">
            <div>
              <span className="eyebrow">OVERVIEW</span>
              <h1>Student Management</h1>
              <p>
                A central place to manage student information
                and academic records.
              </p>
            </div>

            <div className="welcome-right">
              <span className="online-indicator"></span>
              <span>System operational</span>
            </div>
          </div>

          <div className="section-heading">
            <div>
              <h2>At a glance</h2>
              <p>A quick overview of your student database.</p>
            </div>
            <span className="live-label">LIVE DATA</span>
          </div>

          <div className="stats-grid">
            <div className="stat-card stat-green">
              <div className="stat-top">
                <span>REGISTERED STUDENTS</span>
                <span className="stat-symbol">01</span>
              </div>
              <strong>{students.length}</strong>
              <p>Students in the database</p>
            </div>

            <div className="stat-card stat-sand">
              <div className="stat-top">
                <span>COURSES</span>
                <span className="stat-symbol">02</span>
              </div>
              <strong>{totalCourses}</strong>
              <p>Different courses registered</p>
            </div>

            <div className="stat-card stat-blue">
              <div className="stat-top">
                <span>DATABASE STATUS</span>
                <span className="stat-symbol">03</span>
              </div>
              <strong className="connected-text">
                {loading ? "Checking..." : error ? "Offline" : "Connected"}
              </strong>
              <p>Student records are accessible</p>
            </div>
          </div>
        </section>

        {/* REGISTRATION */}
        <section id="student-form" className="panel registration-panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">STUDENT INFORMATION</span>
              <h2>{editId ? "Update student details" : "Register a student"}</h2>
              <p>
                {editId
                  ? "Make changes to the selected student record."
                  : "Enter the details below to add a new student."}
              </p>
            </div>

            <div className="form-number">01 / FORM</div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="student-name">Full name</label>
                <input
                  id="student-name"
                  type="text"
                  placeholder="e.g. Aina Ahmad"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="student-email">Email address</label>
                <input
                  id="student-email"
                  type="email"
                  placeholder="e.g. aina@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="student-course">Course</label>
                <input
                  id="student-course"
                  type="text"
                  placeholder="e.g. Computer Science"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  required
                />
              </div>
            </div>

            {error && (
              <div className="message error-message" role="alert">
                {error}
              </div>
            )}

            {notice && (
              <div className="message success-message" role="status">
                {notice}
              </div>
            )}

            <div className="form-footer">
              <p>All fields are required.</p>

              <div className="form-buttons">
                {editId && (
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                )}

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editId
                    ? "Save changes"
                    : "＋ Add student"}
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* STUDENT DIRECTORY */}
        <section id="directory" className="panel directory-panel">
          <div className="directory-header">
            <div>
              <span className="eyebrow">RECORDS DATABASE</span>
              <h2>Student directory</h2>
              <p>Browse and manage all registered students.</p>
            </div>

            <div className="record-count">
              <strong>{students.length}</strong>
              <span> TOTAL RECORDS</span>
            </div>
          </div>

          <div className="table-toolbar">
            <div className="search-box">
              <span>⌕</span>
              <input
                type="search"
                placeholder="Search by name, email or course..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <span className="showing-count">
              Showing {filteredStudents.length} of {students.length} records
            </span>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>STUDENT</th>
                  <th>EMAIL ADDRESS</th>
                  <th>COURSE</th>
                  <th className="action-column">ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="4" className="empty-state">
                      Loading student records...
                    </td>
                  </tr>
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="empty-state">
                      {search
                        ? "No matching students found."
                        : "No student records available yet."}
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <div className="student-name">
                          <div className="initial">
                            {student.name?.charAt(0).toUpperCase()}
                          </div>
                          <strong>{student.name}</strong>
                        </div>
                      </td>

                      <td>{student.email}</td>

                      <td>
                        <span className="course-tag">
                          {student.course || "Not specified"}
                        </span>
                      </td>

                      <td>
                        <div className="row-actions">
                          <button
                            className="edit-action"
                            onClick={() => handleEdit(student)}
                          >
                            Edit
                          </button>

                          <button
                            className="delete-action"
                            onClick={() => handleDelete(student.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="table-bottom">
            <span>STUDENT RECORDS MANAGEMENT</span>
            <span>{filteredStudents.length} records displayed</span>
          </div>
        </section>

        <footer className="page-footer">
          <span>Student Records © 2026</span>
          <span>Campus Administration Portal</span>
        </footer>

      </main>
    </div>
  );
}

export default App;
