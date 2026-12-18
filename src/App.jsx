import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity, ArrowRight, ArrowUpRight, Bell, CalendarDays, Check, CheckCircle2, ChevronDown,
  ChevronRight, CircleHelp, Clock3, Download, FileHeart, FilePlus2, FileText, Filter, Heart,
  HeartPulse, LayoutDashboard, LogOut, Mail, Menu, MessageCircle, MoreHorizontal, Palette, Plus,
  Search, Settings, ShieldCheck, SlidersHorizontal, Stethoscope, UserRound, Users, Video, X, Zap,
} from "lucide-react";
import { apiRequest } from "./api.js";

const initialDoctors = [
  { id: 1, name: "Dr. Amelia Chen", specialty: "Cardiology", experience: "12 years experience", rating: "4.98", reviews: 284, fee: 85, next: "Today, 2:30 PM", color: "lavender", initials: "AC", online: true },
  { id: 2, name: "Dr. Marcus Rivera", specialty: "Dermatology", experience: "8 years experience", rating: "4.95", reviews: 196, fee: 70, next: "Today, 3:15 PM", color: "peach", initials: "MR", online: true },
  { id: 3, name: "Dr. Priya Kapoor", specialty: "General Practice", experience: "15 years experience", rating: "4.99", reviews: 412, fee: 60, next: "Tomorrow, 9:00 AM", color: "mint", initials: "PK", online: false },
  { id: 4, name: "Dr. James Okafor", specialty: "Neurology", experience: "10 years experience", rating: "4.91", reviews: 153, fee: 95, next: "Tomorrow, 11:30 AM", color: "blue", initials: "JO", online: true },
  { id: 5, name: "Dr. Sofia Andersson", specialty: "Pediatrics", experience: "9 years experience", rating: "4.97", reviews: 231, fee: 75, next: "Wed, 10:00 AM", color: "rose", initials: "SA", online: false },
  { id: 6, name: "Dr. Ethan Brooks", specialty: "Orthopedics", experience: "14 years experience", rating: "4.96", reviews: 308, fee: 90, next: "Wed, 1:45 PM", color: "sand", initials: "EB", online: true },
];
const dateOffset = (days) => new Date(Date.now() + days * 86400000).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
const seedAppointments = [
  { id: "APT-2048", doctor: "Dr. Amelia Chen", specialty: "Cardiology", date: "Today", time: "2:30 PM", kind: "Video consultation", status: "Confirmed", initials: "AC", color: "lavender" },
  { id: "APT-2043", doctor: "Dr. Marcus Rivera", specialty: "Dermatology", date: "Tomorrow", time: "10:00 AM", kind: "Video consultation", status: "Pending", initials: "MR", color: "peach" },
  { id: "APT-2012", doctor: "Dr. Priya Kapoor", specialty: "General Practice", date: dateOffset(-8), time: "9:30 AM", kind: "Video consultation", status: "Completed", initials: "PK", color: "mint" },
];
const seedDoctorAppointments = [
  { id: "APT-3048", doctor: "Olivia Bennett", specialty: "Cardiology follow-up", date: "Today", time: "9:30 AM", kind: "Video consultation", status: "Confirmed", initials: "OB", color: "mint" },
  { id: "APT-3043", doctor: "Noah Williams", specialty: "Cardiology consultation", date: "Today", time: "11:00 AM", kind: "Video consultation", status: "Pending", initials: "NW", color: "peach" },
  { id: "APT-3012", doctor: "Emma Johnson", specialty: "Blood pressure review", date: dateOffset(-3), time: "2:15 PM", kind: "Video consultation", status: "Completed", initials: "EJ", color: "lavender" },
];
const initialRecords = [
  { id: "REC-129", title: "Annual health checkup", category: "Lab results", date: dateOffset(-10), by: "City Medical Laboratory", icon: Activity },
  { id: "REC-128", title: "Blood pressure follow-up", category: "Visit summary", date: dateOffset(-23), by: "Dr. Amelia Chen", icon: HeartPulse },
  { id: "REC-126", title: "Allergy screening", category: "Lab results", date: dateOffset(-90), by: "Northside Diagnostics", icon: FileHeart },
];
const initialPrescriptions = [
  { id: "RX-0831", title: "Lisinopril 10mg", doctor: "Dr. Amelia Chen", date: dateOffset(-2), status: "Active" },
  { id: "RX-0794", title: "Vitamin D3 2000 IU", doctor: "Dr. Priya Kapoor", date: dateOffset(-22), status: "Active" },
];
const seedPatients = [
  { id: "demo-olivia", name: "Olivia Bennett", email: "olivia@example.test" },
  { id: "demo-noah", name: "Noah Williams", email: "noah@example.test" },
  { id: "demo-emma", name: "Emma Johnson", email: "emma@example.test" },
];
const defaultPreferences = {
  appointmentReminders: true,
  prescriptionUpdates: true,
  careMessages: true,
  weeklySummary: false,
  compactLayout: false,
  reduceMotion: false,
};
function loadPreferences() {
  try {
    const stored = JSON.parse(localStorage.getItem("carebridge_preferences") || "{}");
    return Object.fromEntries(Object.keys(defaultPreferences).map((key) => [
      key,
      typeof stored[key] === "boolean" ? stored[key] : defaultPreferences[key],
    ]));
  } catch {
    return defaultPreferences;
  }
}
const navigation = {
  Patient: [
    { label: "Overview", icon: LayoutDashboard }, { label: "Find doctors", icon: Search },
    { label: "Appointments", icon: CalendarDays }, { label: "Medical records", icon: FileHeart },
    { label: "Prescriptions", icon: FileText }, { label: "Messages", icon: MessageCircle },
  ],
  Doctor: [
    { label: "Overview", icon: LayoutDashboard }, { label: "Appointments", icon: CalendarDays },
    { label: "My patients", icon: Users }, { label: "Schedule", icon: Clock3 },
    { label: "Prescriptions", icon: FileText }, { label: "Messages", icon: MessageCircle },
  ],
  Admin: [
    { label: "Overview", icon: LayoutDashboard }, { label: "Doctors", icon: Stethoscope },
    { label: "Patients", icon: Users }, { label: "Appointments", icon: CalendarDays },
    { label: "Departments", icon: HeartPulse }, { label: "Reports", icon: Activity },
  ],
};

function Avatar({ initials, color = "mint", size = "" }) {
  return <span className={`avatar ${color} ${size}`}>{initials}</span>;
}
function Status({ children }) {
  const style = String(children).toLowerCase();
  return <span className={`status status-${style}`}>{children}</span>;
}
function Button({ children, variant = "primary", className = "", ...props }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>;
}

export default function App() {
  const [role, setRole] = useState("Patient");
  const [page, setPage] = useState("Overview");
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [doctors, setDoctors] = useState(initialDoctors);
  const [appointments, setAppointments] = useState(seedAppointments);
  const [records, setRecords] = useState(initialRecords);
  const [prescriptions, setPrescriptions] = useState(initialPrescriptions);
  const [patients, setPatients] = useState([]);
  const [departments, setDepartments] = useState(["Cardiology", "Dermatology", "General Practice", "Neurology", "Pediatrics", "Orthopedics"]);
  const [availability, setAvailability] = useState({ days: "Monday – Friday", start: "09:00", end: "17:00" });
  const [preferences, setPreferences] = useState(loadPreferences);
  const [settingsSection, setSettingsSection] = useState("Account");
  const [modal, setModal] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("All specialties");
  const [notice, setNotice] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [videoError, setVideoError] = useState("");
  const videoRef = useRef(null);

  useEffect(() => {
    try { localStorage.setItem("carebridge_preferences", JSON.stringify(preferences)); } catch { /* browser storage may be unavailable */ }
  }, [preferences]);
  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), 3400);
    return () => window.clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (page !== "Video consultation") {
      if (videoRef.current?.srcObject) videoRef.current.srcObject.getTracks().forEach((track) => track.stop());
      setIsConnected(false);
      setVideoError("");
    }
  }, [page]);
  useEffect(() => {
    if (!token || user?.demo) return undefined;
    let active = true;
    const loadDoctors = apiRequest(user?.role === "Admin" ? "/admin/doctors" : "/doctors", { token }).then((result) => {
      if (!active) return;
      setDoctors(result.doctors.map((doctor, index) => ({
        ...doctor,
        name: doctor.name.startsWith("Dr. ") ? doctor.name : `Dr. ${doctor.name}`,
        initials: doctor.name.split(" ").slice(0, 2).map((part) => part[0]).join(""),
        color: ["mint", "lavender", "peach", "blue"][index % 4],
        experience: "Verified clinician",
        rating: "New",
        reviews: 0,
        fee: 80,
        next: "Schedule online",
        online: true,
      })));
    });
    const loadAppointments = apiRequest("/appointments", { token }).then((result) => {
      if (!active) return;
      setAppointments(result.appointments.map((item) => {
        const scheduled = new Date(item.scheduled_at);
        const otherParty = user?.role === "Doctor" ? item.patient : item.doctor;
        const otherPartyName = otherParty.name.startsWith("Dr. ") ? otherParty.name : user?.role === "Doctor" ? otherParty.name : `Dr. ${otherParty.name}`;
        return {
          id: `APT-${item.id}`,
          backendId: item.id,
          doctor: otherPartyName,
          specialty: item.doctor.specialty || "Care provider",
          date: scheduled.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
          time: scheduled.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }),
          kind: item.kind,
          status: item.status,
          initials: otherParty.name.split(" ").slice(0, 2).map((part) => part[0]).join(""),
          color: "mint",
        };
      }));
    });
    const loadHealthData = user?.role === "Patient" ? Promise.all([
      apiRequest(`/patients/${user.id}/medical-records`, { token }),
      apiRequest(`/patients/${user.id}/prescriptions`, { token }),
    ]).then(([recordResult, prescriptionResult]) => {
      if (!active) return;
      setRecords(recordResult.records.map((record) => ({
        id: `REC-${record.id}`,
        title: record.title,
        category: record.category,
        date: new Date(record.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
        by: record.uploaded_by.name,
        icon: FileText,
      })));
      setPrescriptions(prescriptionResult.prescriptions.map((item) => ({
        id: `RX-${item.id}`,
        title: item.medication,
        doctor: item.doctor.name.startsWith("Dr. ") ? item.doctor.name : `Dr. ${item.doctor.name}`,
        date: new Date(item.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
        status: item.status,
        instructions: item.instructions,
      })));
    }) : Promise.resolve();
    const loadPatients = ["Doctor", "Admin"].includes(user?.role)
      ? apiRequest("/patients", { token }).then((result) => { if (active) setPatients(result.patients); })
      : Promise.resolve();
    Promise.allSettled([loadDoctors, loadAppointments, loadHealthData, loadPatients]).then((results) => {
      if (!active) return;
      const failed = results.find((result) => result.status === "rejected");
      if (failed) setNotice(`Some live data could not be loaded: ${failed.reason.message}`);
    });
    return () => { active = false; };
  }, [token, user?.demo, user?.id, user?.role]);

  const filteredDoctors = useMemo(() => doctors.filter((doctor) => {
    const matchSearch = `${doctor.name} ${doctor.specialty}`.toLowerCase().includes(query.toLowerCase());
    return matchSearch && (specialty === "All specialties" || doctor.specialty === specialty);
  }), [doctors, query, specialty]);

  const setActiveRole = (nextRole) => {
    setRole(nextRole);
    setPage("Overview");
    setMenuOpen(false);
  };
  const signOut = () => {
    setUser(null);
    setToken(null);
    setDoctors(initialDoctors);
    setAppointments(seedAppointments);
    setRecords(initialRecords);
    setPrescriptions(initialPrescriptions);
    setPatients([]);
    setPage("Overview");
    setNotice("You have been signed out.");
  };
  const demoLogin = (nextRole) => {
    const demoUser = { name: nextRole === "Patient" ? "Olivia Bennett" : nextRole === "Doctor" ? "Dr. Amelia Chen" : "Platform Admin", role: nextRole, email: `${nextRole.toLowerCase()}@carebridge.demo`, demo: true };
    setToken(null);
    setDoctors(initialDoctors);
    setAppointments(nextRole === "Doctor" ? seedDoctorAppointments : seedAppointments);
    setRecords(initialRecords);
    setPrescriptions(initialPrescriptions);
    setPatients(["Doctor", "Admin"].includes(nextRole) ? seedPatients : []);
    setUser(demoUser);
    setActiveRole(nextRole);
    setNotice(`${nextRole} demo portal opened`);
  };
  const handleLogin = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setLoading(true);
    try {
      const result = await apiRequest("/auth/login", { method: "POST", body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      setToken(result.access_token);
      setUser(result.user);
      setAppointments([]);
      setRecords([]);
      setPrescriptions([]);
      setPatients([]);
      setDoctors([]);
      setRole(result.user.role);
      setPage("Overview");
      setModal("");
      setNotice("Welcome back.");
    } catch (error) { setNotice(error.message); }
    finally { setLoading(false); }
  };
  const handleRegister = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    setLoading(true);
    try {
      await apiRequest("/auth/register", { method: "POST", body: JSON.stringify(payload) });
      setModal("login");
      setNotice("Registration submitted. You can now sign in.");
    } catch (error) { setNotice(error.message); }
    finally { setLoading(false); }
  };
  const bookAppointment = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const chosen = doctors.find((doctor) => String(doctor.id) === String(form.get("doctor")));
    const scheduledAt = new Date(`${form.get("date")}T${form.get("time")}:00`);
    const appointment = {
      id: `APT-${Math.floor(2050 + Math.random() * 7000)}`,
      doctor: chosen?.name || "Dr. Amelia Chen",
      specialty: chosen?.specialty || "General Practice",
      date: scheduledAt.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
      time: scheduledAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }),
      kind: form.get("kind") === "video" ? "Video consultation" : "In-person visit",
      status: role === "Doctor" ? "Pending" : "Confirmed",
      initials: chosen?.initials || "AC",
      color: chosen?.color || "mint",
    };
    setAppointments((current) => [appointment, ...current]);
    if (token && !user?.demo) {
      try {
        const result = await apiRequest("/appointments", { method: "POST", token, body: JSON.stringify({ doctor_id: chosen?.id, scheduled_at: scheduledAt.toISOString(), kind: appointment.kind }) });
        setAppointments((current) => current.map((item) => item.id === appointment.id ? { ...item, backendId: result.appointment.id } : item));
      } catch (error) {
        setAppointments((current) => current.filter((item) => item.id !== appointment.id));
        setNotice(`Appointment could not be saved: ${error.message}`);
        return;
      }
    }
    setModal("");
    setRescheduleTarget(null);
    setNotice("Appointment booked successfully.");
    setPage("Appointments");
  };
  const openReschedule = (appointment) => {
    setRescheduleTarget(appointment);
    setModal("reschedule");
  };
  const rescheduleAppointment = async (event) => {
    event.preventDefault();
    if (!rescheduleTarget) return;
    const form = new FormData(event.currentTarget);
    const scheduledAt = new Date(`${form.get("date")}T${form.get("time")}:00`);
    if (token && !user?.demo) {
      try {
        await apiRequest(`/appointments/${rescheduleTarget.backendId ?? rescheduleTarget.id.replace("APT-", "")}`, {
          method: "PATCH",
          token,
          body: JSON.stringify({ scheduled_at: scheduledAt.toISOString() }),
        });
      } catch (error) {
        setNotice(`Appointment could not be rescheduled: ${error.message}`);
        return;
      }
    }
    setAppointments((current) => current.map((item) => item.id === rescheduleTarget.id ? {
      ...item,
      date: scheduledAt.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
      time: scheduledAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }),
    } : item));
    setModal("");
    setRescheduleTarget(null);
    setNotice("Appointment rescheduled.");
  };
  const updateAppointment = async (id, status) => {
    const previous = appointments.find((item) => item.id === id);
    setAppointments((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    if (token && !user?.demo) {
      try { await apiRequest(`/appointments/${previous?.backendId ?? id.replace("APT-", "")}`, { method: "PATCH", token, body: JSON.stringify({ status }) }); }
      catch (error) {
        setAppointments((current) => current.map((item) => item.id === id ? { ...item, status: previous?.status || item.status } : item));
        setNotice(`Could not sync appointment: ${error.message}`);
        return;
      }
    }
    setNotice(status === "Cancelled" ? "Appointment cancelled." : `Appointment ${status.toLowerCase()}.`);
  };
  const openBooking = (doctor = null) => { setRescheduleTarget(null); setSelectedDoctor(doctor); setModal("booking"); };
  const startVideo = async () => {
    setVideoError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setVideoError("Camera access requires HTTPS or localhost and a supported browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
      setIsConnected(true);
    } catch (error) {
      setVideoError(error.name === "NotAllowedError" ? "Camera and microphone access was denied. Allow access in your browser settings to continue." : `Unable to start your camera: ${error.message}`);
    }
  };
  const createPrescription = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const patientId = form.get("patient_id");
    const item = { id: `RX-${Math.floor(1000 + Math.random() * 8999)}`, title: form.get("medicine"), doctor: user?.name || "Dr. Amelia Chen", date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }), status: "Active", instructions: form.get("instructions") };
    if (token && !user?.demo && user?.role === "Doctor") {
      try {
        const result = await apiRequest(`/patients/${patientId}/prescriptions`, {
          method: "POST",
          token,
          body: JSON.stringify({ medication: item.title, instructions: item.instructions }),
        });
        item.id = `RX-${result.prescription.id}`;
      } catch (error) {
        setNotice(`Prescription could not be saved: ${error.message}`);
        return;
      }
    }
    setPrescriptions((current) => [item, ...current]);
    setModal("");
    setNotice("Prescription created.");
  };
  const addRecord = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const record = { id: `REC-${Math.floor(130 + Math.random() * 870)}`, title: form.get("title"), category: form.get("category"), date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }), by: user?.name || "Patient upload", icon: FileText };
    setRecords((current) => [record, ...current]);
    if (token && !user?.demo && user?.role === "Patient") {
      apiRequest(`/patients/${user.id}/medical-records`, { method: "POST", token, body: JSON.stringify({ title: record.title, category: record.category }) })
        .then((result) => setRecords((current) => current.map((item) => item.id === record.id ? { ...item, id: `REC-${result.record.id}` } : item)))
        .catch((error) => {
          setRecords((current) => current.filter((item) => item.id !== record.id));
          setNotice(`Record could not be saved to your chart: ${error.message}`);
        });
    }
    setModal("");
    setNotice("Medical record added to your personal chart.");
  };
  const addDepartment = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    if (departments.some((department) => department.toLowerCase() === name.toLowerCase())) {
      setNotice("That department already exists.");
      return;
    }
    setDepartments((current) => [...current, name]);
    setModal("");
    setNotice(`${name} department added.`);
  };
  const saveAvailability = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = { days: String(form.get("days")), start: String(form.get("start")), end: String(form.get("end")) };
    if (next.start >= next.end) {
      setNotice("End time must be later than the start time.");
      return;
    }
    setAvailability(next);
    setModal("");
    setNotice("Availability updated for your schedule.");
  };
  const reviewDoctor = async (id, approved) => {
    if (token && !user?.demo) {
      try {
        const result = await apiRequest(`/admin/doctors/${id}`, { method: "PATCH", token, body: JSON.stringify({ approved }) });
        setDoctors((current) => current.map((doctor) => doctor.id === id ? { ...doctor, doctor_approved: result.doctor.doctor_approved } : doctor));
      } catch (error) {
        setNotice(`Doctor review could not be saved: ${error.message}`);
        return;
      }
    } else {
      setDoctors((current) => current.map((doctor) => doctor.id === id ? { ...doctor, doctor_approved: approved } : doctor));
    }
    setNotice(approved ? "Doctor registration approved." : "Doctor registration rejected.");
  };
  const handleDownload = (prescription) => {
    const text = `CareBridge Digital Prescription\n${prescription.id}\n\nMedication: ${prescription.title}\nPrescribed by: ${prescription.doctor}\nDate: ${prescription.date}\nInstructions: ${prescription.instructions || "Take as directed by your clinician."}\n\nThis sample document is for demonstration only.`;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    link.download = `${prescription.id}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const handleRecordDownload = (record) => {
    const text = `CareBridge Medical Record\n${record.id}\n\nTitle: ${record.title}\nCategory: ${record.category}\nDate: ${record.date}\nAdded by: ${record.by}\n\nThis sample record metadata is for demonstration only.`;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    link.download = `${record.id}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const navigate = (label) => {
    if (!user && !["Overview", "Find doctors", "About us", "Contact us"].includes(label)) {
      setModal("login");
      setNotice("Sign in to access your secure health workspace.");
      return;
    }
    setPage(label);
    setMenuOpen(false);
  };

  const roleInitials = user?.name?.split(" ").slice(-2).map((part) => part[0]).join("") || "G";
  const displayedName = user?.name || "Guest";
  const appointmentRows = role === "Doctor" ? appointments.filter((item) => item.status !== "Cancelled") : appointments;

  return (
    <div className={`app-shell ${preferences.compactLayout ? "compact-view" : ""} ${preferences.reduceMotion ? "reduce-motion" : ""}`}>
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand" role="button" tabIndex="0" onClick={() => navigate("Overview")} onKeyDown={(event) => event.key === "Enter" && navigate("Overview")}>
          <div className="brand-mark"><HeartPulse size={22} strokeWidth={2.5} /></div>
          <span>care<span>bridge</span></span>
        </div>
        <button className="workspace-switch" onClick={() => setMenuOpen(false)}><span className="workspace-icon"><Activity size={17} /></span><span><b>CareBridge Clinic</b><small>Healthcare workspace</small></span><ChevronDown size={15} /></button>
        <div className="side-label">WORKSPACE</div>
        <nav className="side-nav">
          {navigation[role].map(({ label, icon: Icon }) => <button key={label} onClick={() => navigate(label)} className={`side-link ${page === label ? "active" : ""}`}><Icon size={18} /><span>{label}</span>{label === "Appointments" && <em>{appointments.filter((item) => item.status === "Pending").length || 2}</em>}</button>)}
        </nav>
        <div className="side-label side-label-lower">SUPPORT</div>
        <nav className="side-nav">
          <button className={`side-link ${page === "About us" ? "active" : ""}`} onClick={() => navigate("About us")}><CircleHelp size={18} /><span>About us</span></button>
          <button className={`side-link ${page === "Contact us" ? "active" : ""}`} onClick={() => navigate("Contact us")}><MessageCircle size={18} /><span>Contact support</span></button>
          <button className={`side-link ${page === "Settings" ? "active" : ""}`} onClick={() => navigate("Settings")}><Settings size={18} /><span>Settings</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><ShieldCheck size={17} /></div><b>Your care, protected</b><p>Your health information is private and secure.</p><button onClick={() => setNotice("Your privacy controls are enabled.")}>Learn about privacy <ArrowRight size={13} /></button></div>
          <button className="profile-switch" onClick={() => setModal(user ? "account" : "login")}><Avatar initials={roleInitials} color={role === "Doctor" ? "lavender" : role === "Admin" ? "sand" : "mint"} /><span><b>{displayedName}</b><small>{user ? `${role} account${user.demo ? " · Demo" : ""}` : "Public access"}</small></span><MoreHorizontal size={18} /></button>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="mobile-menu" aria-label="Toggle menu" onClick={() => setMenuOpen(!menuOpen)}><Menu size={21} /></button><div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><b>{page}</b></div></div>
          <div className="topbar-actions"><div className="top-date"><CalendarDays size={15} /> {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric", year: "numeric" })}</div><button className="icon-button notification-button" aria-label="Notifications" onClick={() => setNotice("You're all caught up on notifications.")}><Bell size={18} /><i /></button>
            {!user ? <Button variant="light" onClick={() => setModal("login")}>Sign in</Button> : <button className="top-avatar-button" onClick={() => setModal("account")}><Avatar initials={roleInitials} color={role === "Doctor" ? "lavender" : role === "Admin" ? "sand" : "mint"} /></button>}
          </div>
        </header>
        <div className="page-content">
          {!user && page === "Overview" ? <Landing onDemo={demoLogin} onLogin={() => setModal("login")} onNavigate={navigate} /> :
            <PageContent
              page={page} role={role} name={displayedName} doctors={filteredDoctors} allDoctors={doctors}
              appointments={appointmentRows} records={records} prescriptions={prescriptions} patients={patients} departments={departments} availability={availability} preferences={preferences} settingsSection={settingsSection} setSettingsSection={setSettingsSection} query={query} isDemo={user?.demo} user={user}
              onPreferencesChange={(key, value) => setPreferences((current) => ({ ...current, [key]: value }))}
              specialty={specialty} setQuery={setQuery} setSpecialty={setSpecialty}
              onBook={openBooking} onStatus={updateAppointment} onReschedule={openReschedule} onNavigate={navigate} onModal={setModal}
              onDownload={handleDownload} onRecordDownload={handleRecordDownload} onNotice={setNotice} onReviewDoctor={reviewDoctor}
              isConnected={isConnected} onStartVideo={startVideo} videoError={videoError} videoRef={videoRef}
              onAddRecord={addRecord} onCreatePrescription={createPrescription} onContact={() => setModal("contact")}
            />}
        </div>
        <footer className="app-footer"><span>© {new Date().getFullYear()} CareBridge Health, Inc.</span><span><ShieldCheck size={13} /> Privacy-focused care · Your information stays private</span></footer>
      </main>
      {menuOpen && <button className="sidebar-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}
      {modal && <Modal key={modal} type={modal} selectedDoctor={selectedDoctor} rescheduleTarget={rescheduleTarget} doctors={doctors} patients={patients} availability={availability} role={role} user={user} loading={loading} onClose={() => { setModal(""); setRescheduleTarget(null); }} onLogin={handleLogin} onRegister={handleRegister} onRegisterOpen={setModal} onBook={bookAppointment} onReschedule={rescheduleAppointment} onSaveAvailability={saveAvailability} onCreatePrescription={createPrescription} onAddRecord={addRecord} onAddDepartment={addDepartment} onNotice={setNotice} onDemo={demoLogin} onLogout={signOut} onContact={() => { setModal(""); setNotice("Your message has been sent to our care team."); }} />}
      {notice && <div className="toast"><CheckCircle2 size={17} />{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15} /></button></div>}
    </div>
  );
}

function Landing({ onDemo, onLogin, onNavigate }) {
  return <div className="landing-page">
    <section className="landing-hero">
      <div className="hero-copy"><span className="eyebrow"><span className="eyebrow-dot" /> HEALTHCARE, ON YOUR TERMS</span><h1>Better care.<br /><span>Closer to home.</span></h1><p>Connect with trusted doctors, manage your health, and feel better — all from one simple, secure place.</p>
        <div className="hero-actions"><Button onClick={() => onDemo("Patient")}>Explore patient portal <ArrowRight size={17} /></Button><button className="text-button" onClick={onLogin}>Sign in to your account <ArrowUpRight size={16} /></button></div>
        <div className="hero-trust"><div className="trust-avatars"><Avatar initials="AC" color="lavender" /><Avatar initials="MR" color="peach" /><Avatar initials="PK" color="mint" /></div><span><b>4.9/5</b> from 2,400+ happy patients</span></div>
      </div>
      <div className="hero-visual"><div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" /><div className="visual-center"><div className="doctor-illustration"><div className="doctor-hair" /><div className="doctor-face"><span /><i /></div><div className="doctor-coat"><HeartPulse size={27} /></div></div></div>
        <div className="floating-card appointment-float"><span className="float-icon"><Video size={17} /></span><span><b>Video appointment</b><small>Today at 2:30 PM</small></span><span className="float-live">LIVE</span></div>
        <div className="floating-card care-float"><span className="care-check"><Check size={16} /></span><span><b>Your health, in sync</b><small>All records in one place</small></span></div>
        <div className="floating-card rating-float"><span className="star">✦</span><span><b>Top-rated doctors</b><small>Care you can count on</small></span></div>
        <div className="visual-dots dots-a" /><div className="visual-dots dots-b" />
      </div>
    </section>
    <section className="service-strip"><div><span className="service-icon"><Video size={19} /></span><span><b>Virtual consultations</b><small>Talk to a doctor, anywhere</small></span></div><div><span className="service-icon"><CalendarDays size={19} /></span><span><b>Easy appointments</b><small>Care that fits your schedule</small></span></div><div><span className="service-icon"><FileHeart size={19} /></span><span><b>Your health records</b><small>Everything in one secure place</small></span></div><div><span className="service-icon"><ShieldCheck size={19} /></span><span><b>Privacy comes first</b><small>Your health data stays yours</small></span></div></section>
    <section className="specialties-section"><div className="section-heading"><div><span className="eyebrow">CARE THAT CONNECTS</span><h2>Find the right care for you</h2><p>Experienced specialists, ready when you need them.</p></div><button className="text-button" onClick={() => { onDemo("Patient"); onNavigate("Find doctors"); }}>Browse all doctors <ArrowRight size={16} /></button></div>
      <div className="specialty-grid">{[["Heart health", HeartPulse, "Cardiology", "Coral"], ["Skin & wellness", Activity, "Dermatology", "Lilac"], ["Everyday health", Stethoscope, "General Practice", "Aqua"], ["Mind & nerves", Zap, "Neurology", "Yellow"]].map(([title, Icon, key, tone]) => <button className={`specialty-tile ${tone.toLowerCase()}`} key={key} onClick={() => { onDemo("Patient"); onNavigate("Find doctors"); }}><span><Icon size={21} /></span><b>{title}</b><small>Explore specialists <ArrowRight size={13} /></small></button>)}</div>
    </section>
    <section className="landing-bottom"><div><h2>Care that fits your life.</h2><p>Join thousands who are making their health a priority.</p></div><Button onClick={() => onDemo("Patient")}>Get started today <ArrowRight size={16} /></Button></section>
  </div>;
}

function PageContent(props) {
  const { page, role, name, doctors, allDoctors, appointments, records, prescriptions, patients, departments, availability, preferences, settingsSection, setSettingsSection, query, setQuery, specialty, setSpecialty, isDemo, user, onPreferencesChange, onBook, onStatus, onNavigate, onModal, onDownload, onRecordDownload, onNotice, onReviewDoctor, isConnected, onStartVideo, videoError, videoRef, onAddRecord, onCreatePrescription } = props;
  const upcoming = appointments.filter((item) => ["Confirmed", "Pending"].includes(item.status));
  const firstAppointment = upcoming[0];
  const patientDirectory = (isDemo ? seedPatients : patients).filter((patient) => patient.name.toLowerCase().includes(query.toLowerCase()));
  if (page === "Overview") return <Dashboard {...props} upcoming={upcoming} firstAppointment={firstAppointment} />;
  if (page === "Settings") return <SettingsPage
    role={role}
    user={user}
    preferences={preferences}
    section={settingsSection}
    onSectionChange={setSettingsSection}
    onPreferenceChange={onPreferencesChange}
    onAccount={() => onModal("account")}
    onContact={() => onModal("contact")}
    onNotice={onNotice}
  />;
  if (page === "Find doctors") return <div className="page-view">
    <PageHeading eyebrow="YOUR CARE TEAM" title="Find your doctor" subtitle="Discover experienced specialists and book care that works for you." action={<Button onClick={() => onModal("doctor-register")}>Join as a doctor <Plus size={16} /></Button>} />
    <div className="doctor-search-panel"><div className="search-field"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search doctors or specialties..." /></div><div className="select-field"><Filter size={16} /><select value={specialty} onChange={(event) => setSpecialty(event.target.value)}><option>All specialties</option>{[...new Set(allDoctors.map((doctor) => doctor.specialty))].map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={15} /></div><span className="results-count">{doctors.length} doctors</span></div>
    <div className="doctor-grid">{doctors.map((doctor) => <DoctorCard doctor={doctor} key={doctor.id} onBook={() => onBook(doctor)} onNotice={onNotice} />)}</div>
    {!doctors.length && <EmptyState title="No doctors found" text="Try another name or specialty to find the care you need." />}
  </div>;
  if (page === "Appointments") return <div className="page-view"><PageHeading eyebrow="YOUR CARE, ORGANIZED" title={role === "Doctor" ? "Appointment requests" : "Your appointments"} subtitle={role === "Doctor" ? "Review upcoming visits and manage your patient schedule." : "Keep track of your upcoming and past consultations."} action={role === "Doctor" ? null : <Button onClick={() => onBook(null)}>Book an appointment <Plus size={16} /></Button>} /><AppointmentsPanel appointments={appointments} role={role} onStatus={onStatus} onReschedule={props.onReschedule} onNavigate={onNavigate} onModal={onModal} /></div>;
  if (page === "Medical records") return <div className="page-view"><PageHeading eyebrow="YOUR HEALTH, IN ONE PLACE" title="Medical records" subtitle="A secure, organized home for your health history and documents." action={<Button onClick={() => onModal("record")}>Add a record <Plus size={16} /></Button>} /><div className="record-summary"><div className="record-summary-icon"><ShieldCheck size={22} /></div><div><b>Your records are private</b><p>Only you and the care providers you authorize can access your medical information.</p></div><button onClick={() => onNotice("Your records are visible only to you and your authorized care team.")}>Privacy settings <ArrowRight size={14} /></button></div><div className="table-card"><div className="table-title"><div><h3>Health documents</h3><span>{records.length} files in your personal chart</span></div><button className="icon-button" onClick={() => onNotice("Showing all medical records.")}><Filter size={17} /></button></div><div className="records-list">{records.map((record) => { const Icon = record.icon || FileText; return <div className="record-row" key={record.id}><div className="record-file-icon"><Icon size={19} /></div><div className="record-main"><b>{record.title}</b><small>{record.category} <span>·</span> {record.by}</small></div><div className="record-date">{record.date}</div><button className="icon-button" aria-label={`Download ${record.title}`} onClick={() => onRecordDownload(record)}><Download size={17} /></button></div>; })}</div></div></div>;
  if (page === "Prescriptions") return <div className="page-view"><PageHeading eyebrow="TREATMENT, MADE SIMPLE" title="Digital prescriptions" subtitle="View, manage and download prescriptions from your care team." action={role === "Doctor" ? <Button onClick={() => onModal("prescription")}>New prescription <Plus size={16} /></Button> : null} /><div className="prescription-grid">{prescriptions.map((item) => <article className="prescription-card" key={item.id}><div className="prescription-top"><span className="prescription-icon"><FileText size={21} /></span><Status>{item.status}</Status></div><span className="prescription-id">{item.id}</span><h3>{item.title}</h3><p>Prescribed by {item.doctor}</p><div className="prescription-meta"><CalendarDays size={14} /> {item.date}</div><button className="download-button" onClick={() => onDownload(item)}><Download size={15} /> Download prescription</button></article>)}{role === "Doctor" && <button className="new-prescription-card" onClick={() => onModal("prescription")}><span><Plus size={21} /></span><b>Create a prescription</b><small>Send a digital prescription to a patient</small></button>}</div>{prescriptions.length === 0 && <EmptyState title="No prescriptions yet" text="Your prescriptions will appear here after a consultation." />}</div>;
  if (page === "Video consultation") return <div className="page-view"><PageHeading eyebrow="VIDEO CONSULTATION" title="Video consultation" subtitle="Camera preview for your visit. A live remote call requires a connected care provider." action={<span className="secure-tag"><ShieldCheck size={15} /> Private preview</span>} /><div className="video-room"><div className="video-main"><video ref={videoRef} autoPlay playsInline muted className={isConnected ? "video-live" : "video-placeholder"} />{!isConnected && <div className="video-welcome"><div className="video-avatar"><Video size={28} /></div><h2>Your consultation room</h2><p>Turn on your camera and microphone to preview your setup.</p></div>}<div className="video-controls"><button className="video-control" onClick={onStartVideo}><Video size={18} /><span>{isConnected ? "Camera on" : "Camera preview"}</span></button><button className="video-control" onClick={() => onNotice("Microphone access is requested with camera access.")}><MessageCircle size={18} /><span>Audio settings</span></button><button className="video-control end-call" onClick={() => onNavigate("Appointments")}><X size={18} /><span>Leave room</span></button></div></div><aside className="video-sidebar"><div><span className="eyebrow">UP NEXT</span><h3>{firstAppointment?.doctor || "No appointment selected"}</h3><p>{firstAppointment ? `${firstAppointment.specialty} · ${firstAppointment.date}, ${firstAppointment.time}` : "Book a consultation to get started."}</p><div className="video-doctor-avatar"><Avatar initials={firstAppointment?.initials || "DR"} color={firstAppointment?.color || "mint"} size="large" /><span><b>{firstAppointment?.doctor || "CareBridge clinician"}</b><small>Verified care provider</small></span></div></div><div className="video-checklist"><b>Before you begin</b><p><CheckCircle2 size={15} /> Find a quiet, private space</p><p><CheckCircle2 size={15} /> Check your connection</p><p><CheckCircle2 size={15} /> Have your questions ready</p></div></aside></div>{videoError && <p className="inline-error">{videoError}</p>}</div>;
  if (page === "Schedule") return <div className="page-view"><PageHeading eyebrow="DOCTOR WORKSPACE" title="Your schedule" subtitle="Manage your availability and upcoming patient visits." action={<Button onClick={() => onModal("availability")}>Set availability <Plus size={16} /></Button>} /><div className="schedule-banner"><div className="schedule-date"><span>TODAY</span><b>{new Date().getDate()}</b><small>{new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", year: "numeric" })}</small></div><div><h3>{availability.days} · {availability.start}–{availability.end}</h3><p>You have {appointments.filter((item) => item.status !== "Cancelled").length} appointments scheduled. Manage patient visits and availability.</p></div><Button variant="outline" onClick={() => onModal("availability")}>Manage hours</Button></div><AppointmentsPanel appointments={appointments} role="Doctor" onStatus={onStatus} onReschedule={props.onReschedule} onNavigate={onNavigate} onModal={onModal} /></div>;
  if (page === "My patients" || page === "Patients") return <div className="page-view"><PageHeading eyebrow="CARE DIRECTORY" title={page === "Patients" ? "Patient directory" : "My patients"} subtitle="Patient information is shown only when you have an active care relationship." /><div className="table-card"><div className="table-title"><div><h3>Recent patients</h3><span>{patientDirectory.length} authorized patient records</span></div><div className="search-field compact-search"><Search size={16} /><input placeholder="Search patients..." value={query} onChange={(event) => setQuery(event.target.value)} /></div></div><div className="patient-list">{patientDirectory.map((patient, index) => <div className="patient-row" key={patient.id}><Avatar initials={patient.name.split(" ").map((part) => part[0]).join("")} color={["mint", "peach", "lavender"][index % 3]} /><div><b>{patient.name}</b><small>{isDemo ? `Demo patient · PT-00${421 + index}` : patient.email} · Authorized</small></div><span className="patient-last-visit">{isDemo ? ["Last visit · May 12", "Last visit · May 08", "Last visit · May 03"][index % 3] : "Authorized care relationship"}</span><button className="small-action" onClick={() => onNotice("Patient chart opened with authorized information.")}>View chart <ArrowRight size={14} /></button></div>)}{!patientDirectory.length && <EmptyState title="No authorized patients" text="Patients appear here after an appointment is confirmed or completed." />}</div></div></div>;
  if (page === "Doctors") return <div className="page-view"><PageHeading eyebrow="PLATFORM MANAGEMENT" title="Doctor management" subtitle="Review provider profiles and registration status." action={<Button onClick={() => onModal("doctor-register")}>Add a doctor <Plus size={16} /></Button>} /><div className="admin-approval"><ShieldCheck size={20} /><span><b>{allDoctors.filter((doctor) => doctor.doctor_approved === false).length} registrations awaiting review</b><small>Verify clinical credentials before approving provider access.</small></span><Button variant="outline" onClick={() => onNotice(allDoctors.some((doctor) => doctor.doctor_approved === false) ? "Pending registrations are listed below." : "No doctor registrations are waiting for review.")}>Review applications</Button></div><div className="table-card"><div className="table-title"><div><h3>Registered doctors</h3><span>{allDoctors.length} providers across the network</span></div><button className="icon-button" onClick={() => onNotice("Doctor list filters are up to date.")}><Filter size={17} /></button></div><div className="doctor-admin-list">{allDoctors.map((doctor) => <div className="doctor-admin-row" key={doctor.id}><Avatar initials={doctor.initials} color={doctor.color} /><div><b>{doctor.name}</b><small>{doctor.specialty} · {doctor.experience}</small></div><Status>{doctor.doctor_approved === false ? "Pending" : "Active"}</Status>{doctor.doctor_approved === false ? <button className="small-action" onClick={() => onReviewDoctor(doctor.id, true)}>Approve <Check size={13} /></button> : <button className="small-action" onClick={() => onNotice(`${doctor.name}'s profile opened.`)}>View profile <ArrowRight size={14} /></button>}</div>)}</div></div></div>;
  if (page === "Departments") return <div className="page-view"><PageHeading eyebrow="PLATFORM MANAGEMENT" title="Departments" subtitle="Manage specialties and the care services available to patients." action={<Button onClick={() => onModal("department")}>Add department <Plus size={16} /></Button>} /><div className="department-grid">{departments.map((department, index) => <div className="department-card" key={department}><span className={`service-icon department-color-${index % 4}`}><HeartPulse size={19} /></span><div><b>{department}</b><small>{doctors.filter((doctor) => doctor.specialty === department).length || [12, 8, 24, 6, 9, 7][index % 6]} verified providers</small></div><button className="icon-button" onClick={() => onNotice(`${department} settings opened.`)}><MoreHorizontal size={17} /></button></div>)}</div></div>;
  if (page === "Reports") return <div className="page-view"><PageHeading eyebrow="PLATFORM INSIGHTS" title="Reports & analytics" subtitle="A real-time overview of platform activity and care delivery." action={<Button variant="outline" onClick={() => onNotice("Your report has been prepared for download.")}><Download size={16} /> Export report</Button>} /><StatsGrid role="Admin" appointments={appointments} /><div className="report-grid"><div className="chart-card"><div className="table-title"><div><h3>Appointments over time</h3><span>Consultations this week</span></div><span className="chart-legend"><i /> This week</span></div><MiniChart /></div><div className="chart-card"><div className="table-title"><div><h3>Care by specialty</h3><span>Appointment distribution</span></div></div>{[["General practice", 78], ["Cardiology", 64], ["Dermatology", 48], ["Neurology", 34]].map(([label, value]) => <div className="bar-item" key={label}><div><span>{label}</span><b>{value}%</b></div><div className="bar-track"><i style={{ width: `${value}%` }} /></div></div>)}</div></div></div>;
  if (page === "Messages") return <div className="page-view"><PageHeading eyebrow="CARE TEAM COMMUNICATION" title="Messages" subtitle="Stay connected with your care team." action={<Button onClick={() => onModal("contact")}>New message <Plus size={16} /></Button>} /><div className="message-empty"><div><MessageCircle size={26} /></div><h3>Your conversations, all in one place</h3><p>Send a secure message to your care team or ask us a question.</p><Button onClick={() => onModal("contact")}>Start a conversation <ArrowRight size={15} /></Button></div></div>;
  if (page === "About us") return <div className="page-view"><PageHeading eyebrow="ABOUT CAREBRIDGE" title="Care, connected to you." subtitle="We're making quality healthcare easier to reach, easier to manage, and more human." /><div className="about-card"><div className="about-icon"><HeartPulse size={27} /></div><h2>Health shouldn't be hard to access.</h2><p>CareBridge brings patients and trusted healthcare professionals together through secure virtual care. From booking your first appointment to keeping track of your health over time, we're here to make every step feel simpler.</p><div className="about-values"><div><b>Accessible</b><span>Talk to a clinician from wherever you are.</span></div><div><b>Personal</b><span>Care that understands your health journey.</span></div><div><b>Private</b><span>Your information is treated with care.</span></div></div></div></div>;
  if (page === "Contact us") return <div className="page-view"><PageHeading eyebrow="WE'RE HERE FOR YOU" title="Contact our care team" subtitle="Questions about an appointment or need help using CareBridge? Reach out." /><ContactCard onSubmit={(event) => { event.preventDefault(); onNotice("Thanks for reaching out. Our care team will be in touch."); event.currentTarget.reset(); }} /></div>;
  return <Dashboard {...props} upcoming={upcoming} firstAppointment={firstAppointment} />;
}

function SettingsPage({ role, user, preferences, section, onSectionChange, onPreferenceChange, onAccount, onContact, onNotice }) {
  const sections = [
    { label: "Account", description: "Your profile and sign-in", icon: UserRound },
    { label: "Notifications", description: "Care reminders and updates", icon: Bell },
    { label: "Appearance", description: "Display and accessibility", icon: Palette },
    { label: "Security", description: "Privacy and active session", icon: ShieldCheck },
  ];
  const Toggle = ({ preference, label, description }) => (
    <button
      className="settings-toggle-row"
      type="button"
      role="switch"
      aria-checked={preferences[preference]}
      onClick={() => onPreferenceChange(preference, !preferences[preference])}
    >
      <span className="settings-toggle-copy"><b>{label}</b><small>{description}</small></span>
      <span className={`settings-switch ${preferences[preference] ? "on" : ""}`} aria-hidden="true"><i /></span>
    </button>
  );
  return <div className="page-view settings-page">
    <PageHeading eyebrow="YOUR WORKSPACE" title="Settings" subtitle="Make CareBridge feel right for you. Your choices are saved on this device." />
    <div className="settings-layout">
      <nav className="settings-nav" aria-label="Settings sections">
        {sections.map(({ label, description, icon: Icon }) => (
          <button key={label} type="button" className={`settings-nav-item ${section === label ? "selected" : ""}`} aria-current={section === label ? "page" : undefined} onClick={() => onSectionChange(label)}>
            <span className="settings-nav-icon"><Icon size={17} /></span>
            <span><b>{label}</b><small>{description}</small></span>
            <ChevronRight size={15} />
          </button>
        ))}
      </nav>
      <section className="settings-content" aria-live="polite">
        {section === "Account" && <div className="settings-panel">
          <div className="settings-panel-heading"><span className="settings-panel-icon"><UserRound size={19} /></span><div><h2>Account details</h2><p>Your CareBridge identity and current workspace.</p></div></div>
          <div className="settings-profile-card">
            <Avatar initials={user?.name?.split(" ").slice(-2).map((part) => part[0]).join("") || "G"} color={role === "Doctor" ? "lavender" : role === "Admin" ? "sand" : "mint"} size="large" />
            <div><b>{user?.name || "Guest"}</b><span>{role} workspace{user?.demo ? " · Demo account" : ""}</span></div>
            <button type="button" className="small-action" onClick={onAccount}>Manage account <ArrowRight size={14} /></button>
          </div>
          <div className="settings-detail-list">
            <div><span>Email address</span><b>{user?.email || "Sign in to add an email address"}</b></div>
            <div><span>Account type</span><b>{role}</b></div>
            <div><span>Workspace</span><b>CareBridge Clinic</b></div>
          </div>
          <p className="settings-footnote"><ShieldCheck size={15} /> Profile changes are managed by your care organization.</p>
        </div>}
        {section === "Notifications" && <div className="settings-panel">
          <div className="settings-panel-heading"><span className="settings-panel-icon"><Bell size={19} /></span><div><h2>Notification preferences</h2><p>Choose which reminders you want to see in this workspace.</p></div></div>
          <div className="settings-option-list">
            <Toggle preference="appointmentReminders" label="Appointment reminders" description="A heads-up before an upcoming consultation." />
            <Toggle preference="prescriptionUpdates" label="Prescription updates" description="Get notified when a prescription is added or changed." />
            <Toggle preference="careMessages" label="Care team messages" description="Show a reminder when there is a new care-team message." />
            <Toggle preference="weeklySummary" label="Weekly health summary" description="A brief weekly overview of your appointments and records." />
          </div>
          <p className="settings-footnote"><Bell size={15} /> Preferences are saved automatically on this device.</p>
        </div>}
        {section === "Appearance" && <div className="settings-panel">
          <div className="settings-panel-heading"><span className="settings-panel-icon"><Palette size={19} /></span><div><h2>Appearance & accessibility</h2><p>Adjust how CareBridge looks and moves on this device.</p></div></div>
          <div className="appearance-preview"><span className="appearance-swatch"><i /><i /><i /></span><span><b>White & navy</b><small>CareBridge's accessible healthcare theme</small></span><span className="appearance-current">CURRENT</span></div>
          <div className="settings-option-list">
            <Toggle preference="compactLayout" label="Compact layout" description="Reduce spacing to fit more information on screen." />
            <Toggle preference="reduceMotion" label="Reduce animations" description="Turn off decorative movement and transitions." />
          </div>
          <p className="settings-footnote"><SlidersHorizontal size={15} /> Display preferences update immediately and stay on this device.</p>
        </div>}
        {section === "Security" && <div className="settings-panel">
          <div className="settings-panel-heading"><span className="settings-panel-icon"><ShieldCheck size={19} /></span><div><h2>Privacy & security</h2><p>Review your sign-in state and get help with your account.</p></div></div>
          <div className="security-status"><span><ShieldCheck size={19} /></span><div><b>{user?.demo ? "Demo workspace" : user ? "Signed-in session" : "Not signed in"}</b><small>{user?.demo ? "Sample data only. No real patient records are connected." : user ? "Your session is active in this browser." : "Sign in to access your private health workspace."}</small></div><i>{user ? "ACTIVE" : "GUEST"}</i></div>
          <div className="security-info"><b>Your health information matters.</b><p>Only access patient records when you have permission to do so. Demo data is for demonstration and should never be treated as clinical information.</p></div>
          <div className="settings-security-actions"><button type="button" className="small-action" onClick={onContact}><Mail size={14} /> Contact support</button><button type="button" className="button button-outline" onClick={onAccount}>{user ? "Manage session" : "Sign in"} <ArrowRight size={14} /></button></div>
        </div>}
      </section>
    </div>
  </div>;
}

function Dashboard({ role, name, appointments, upcoming, firstAppointment, onBook, onNavigate, onModal, onStatus, onNotice, doctors, allDoctors, records, prescriptions }) {
  const isPatient = role === "Patient";
  const firstName = role === "Doctor" ? name.replace(/^Dr\.\s*/, "").split(" ")[0] : name.split(" ")[0];
  const subtitle = isPatient ? "Here’s your health at a glance." : role === "Doctor" ? "Here’s what’s happening with your practice today." : "Here’s your platform at a glance.";
  return <div className="dashboard">
    <div className="greeting-row"><div><div className="greeting-kicker"><span className="greeting-sun">✦</span> {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric", year: "numeric" }).toUpperCase()}</div><h1>{isPatient ? "Good morning" : "Welcome back"}, <span>{firstName}.</span></h1><p>{subtitle}</p></div><div className="greeting-actions">{role === "Admin" ? <Button variant="outline" onClick={() => onNavigate("Reports")}><Activity size={16} /> View reports</Button> : role === "Doctor" ? <Button variant="outline" onClick={() => onNavigate("Schedule")}><CalendarDays size={16} /> Manage schedule</Button> : <Button onClick={() => onBook(null)}>Book an appointment <Plus size={16} /></Button>}</div></div>
    <StatsGrid role={role} appointments={appointments} />
    <div className="dashboard-grid">
      <section className="panel upcoming-panel"><div className="panel-heading"><div><h2>{role === "Doctor" ? "Today's schedule" : role === "Admin" ? "Recent appointments" : "Upcoming appointment"}</h2><p>{role === "Patient" ? "Your next step toward feeling your best." : "Stay on top of today's care."}</p></div><button className="view-all" onClick={() => onNavigate("Appointments")}>View all <ArrowRight size={15} /></button></div>
        {firstAppointment ? <div className="featured-appointment"><div className="appointment-doctor"><Avatar initials={firstAppointment.initials} color={firstAppointment.color} size="large" /><div><span className="next-label">{firstAppointment.status === "Pending" ? "REQUEST PENDING" : "NEXT APPOINTMENT"}</span><h3>{firstAppointment.doctor}</h3><span>{firstAppointment.specialty}</span></div></div><div className="appointment-divider" /><div className="appointment-details"><div><CalendarDays size={16} /><span>{firstAppointment.date}</span></div><div><Clock3 size={16} /><span>{firstAppointment.time}</span></div><div><Video size={16} /><span>{firstAppointment.kind}</span></div></div><div className="featured-actions"><Status>{firstAppointment.status}</Status>{firstAppointment.kind.includes("Video") && <Button variant="light" onClick={() => onNavigate("Video consultation")}><Video size={15} /> Join visit</Button>}</div></div> : <EmptyState title="No upcoming appointments" text="Book a visit with a trusted CareBridge doctor." action={<Button onClick={() => onBook(null)}>Find a doctor</Button>} />}
        {role === "Doctor" && <div className="mini-appointment-list">{appointments.slice(0, 3).map((item) => <div key={item.id}><Avatar initials={item.initials} color={item.color} /><span><b>{item.doctor.replace("Dr. ", "")}</b><small>{item.date} · {item.time}</small></span><Status>{item.status}</Status></div>)}</div>}
      </section>
      <section className="panel health-panel"><div className="panel-heading"><div><h2>{role === "Admin" ? "Platform activity" : role === "Doctor" ? "Patient outcomes" : "Your health snapshot"}</h2><p>{role === "Patient" ? "A little progress goes a long way." : "A quick look at your impact."}</p></div><button className="icon-button" aria-label="More options" onClick={() => onNotice("Your health summary is up to date.")}><MoreHorizontal size={19} /></button></div>
        {isPatient ? <><div className="health-score"><div className="score-ring"><span><b>82</b><small>/ 100</small></span></div><div><b>Looking good, Olivia!</b><p>Your wellness score is up <strong>8 points</strong> this month.</p><button className="small-link" onClick={() => onNavigate("Medical records")}>View health summary <ArrowRight size={13} /></button></div></div><div className="health-tags"><span><Heart size={14} /> Heart health <b>Good</b></span><span><Activity size={14} /> Activity <b>On track</b></span></div></> : <><div className="outcome-highlight"><div className="outcome-number">{role === "Admin" ? "98.6%" : "94.2%"}<span><ArrowUpRight size={14} /> 4.8%</span></div><p>{role === "Admin" ? "Patient satisfaction" : "Patient satisfaction this month"}</p><MiniChart /></div><div className="outcome-foot"><span><i /> Resolved consultations</span><b>{role === "Admin" ? "1,248" : "86"}</b></div></>}
      </section>
    </div>
    <div className="dashboard-bottom">
      <section className="panel doctor-recommendations"><div className="panel-heading"><div><h2>{role === "Doctor" ? "Your patient care" : role === "Admin" ? "Top doctors" : "Meet your care team"}</h2><p>{role === "Patient" ? "Trusted specialists, ready when you are." : "Professionals making a difference every day."}</p></div><button className="view-all" onClick={() => onNavigate(role === "Admin" ? "Doctors" : "Find doctors")}>View all <ArrowRight size={15} /></button></div><div className="recommendation-row">{allDoctors.slice(0, 3).map((doctor) => <div className="recommendation-card" key={doctor.id}><Avatar initials={doctor.initials} color={doctor.color} size="large" /><div><b>{doctor.name}</b><small>{doctor.specialty}</small><span className="rating"><span>★</span> {doctor.rating} <em>({doctor.reviews})</em></span></div><button aria-label={`View ${doctor.name}`} onClick={() => onNotice(`${doctor.name}'s profile opened.`)}><ArrowUpRight size={16} /></button></div>)}</div></section>
      <section className="panel quick-actions"><div className="panel-heading"><div><h2>Quick actions</h2><p>Everything you need, one click away.</p></div></div><div className="quick-action-list">{(role === "Patient" ? [["Find a doctor", Search, "Find doctors"], ["View medical records", FileHeart, "Medical records"], ["See prescriptions", FileText, "Prescriptions"]] : role === "Doctor" ? [["Manage appointments", CalendarDays, "Appointments"], ["Write a prescription", FileText, "Prescriptions"], ["View patient list", Users, "My patients"]] : [["Manage doctors", Stethoscope, "Doctors"], ["Manage patients", Users, "Patients"], ["View reports", Activity, "Reports"]]).map(([label, Icon, target]) => <button key={label} onClick={() => target === "Prescriptions" && role === "Doctor" ? onModal("prescription") : onNavigate(target)}><span><Icon size={17} /></span><b>{label}</b><ArrowRight size={15} /></button>)}</div></section>
    </div>
  </div>;
}

function StatsGrid({ role, appointments }) {
  const stats = role === "Patient" ? [
    { label: "Total appointments", value: appointments.length, note: "+2 this month", icon: CalendarDays, tone: "mint", trend: "up" },
    { label: "Prescriptions", value: "2", note: "1 refill due soon", icon: FileText, tone: "lilac", trend: "neutral" },
    { label: "Health records", value: "8", note: "All up to date", icon: FileHeart, tone: "peach", trend: "neutral" },
    { label: "Care team", value: "4", note: "Across 3 specialties", icon: Users, tone: "blue", trend: "neutral" },
  ] : role === "Doctor" ? [
    { label: "Today's appointments", value: "8", note: "+2 from yesterday", icon: CalendarDays, tone: "mint", trend: "up" },
    { label: "Pending requests", value: appointments.filter((item) => item.status === "Pending").length || 3, note: "Needs your attention", icon: Clock3, tone: "lilac", trend: "attention" },
    { label: "Active patients", value: "124", note: "+12 this month", icon: Users, tone: "peach", trend: "up" },
    { label: "Patient rating", value: "4.98", note: "From 284 reviews", icon: Heart, tone: "blue", trend: "neutral" },
  ] : [
    { label: "Total patients", value: "2,840", note: "+12.8% this month", icon: Users, tone: "mint", trend: "up" },
    { label: "Active doctors", value: "186", note: "12 new this month", icon: Stethoscope, tone: "lilac", trend: "up" },
    { label: "Appointments", value: appointments.length + 1248, note: "+8.4% this month", icon: CalendarDays, tone: "peach", trend: "up" },
    { label: "Satisfaction", value: "98.6%", note: "Across all patients", icon: Heart, tone: "blue", trend: "up" },
  ];
  return <div className="stats-grid">{stats.map(({ label, value, note, icon: Icon, tone, trend }) => <article className="stat-card" key={label}><div className="stat-top"><span>{label}</span><span className={`stat-icon ${tone}`}><Icon size={18} /></span></div><div className="stat-value">{value}</div><div className={`stat-note ${trend}`}><span>{trend === "up" ? <ArrowUpRight size={13} /> : trend === "attention" ? <Zap size={12} /> : <Check size={12} />}</span>{note}</div></article>)}</div>;
}

function DoctorCard({ doctor, onBook, onNotice }) {
  return <article className="doctor-card"><div className="doctor-card-top"><Avatar initials={doctor.initials} color={doctor.color} size="large" /><button className="icon-button favorite-button" aria-label="Save doctor" onClick={(event) => { event.currentTarget.classList.toggle("favorited"); onNotice(event.currentTarget.classList.contains("favorited") ? `${doctor.name} saved to favorites.` : `${doctor.name} removed from favorites.`); }}><Heart size={17} /></button></div><div className="doctor-name"><h3>{doctor.name}</h3><span><i /> {doctor.online ? "Available today" : "Next available soon"}</span></div><p className="doctor-specialty">{doctor.specialty} <span>·</span> {doctor.experience}</p><div className="doctor-rating"><span>★</span><b>{doctor.rating}</b><small>({doctor.reviews} reviews)</small></div><div className="doctor-availability"><span><CalendarDays size={14} /> Next available</span><b>{doctor.next}</b></div><div className="doctor-card-footer"><span><b>${doctor.fee}</b> <small>/ consultation</small></span><Button variant="light" onClick={onBook}>Book visit <ArrowRight size={14} /></Button></div></article>;
}

function AppointmentsPanel({ appointments, role, onStatus, onReschedule, onNavigate, onModal }) {
  const [tab, setTab] = useState("All");
  const filtered = appointments.filter((appointment) => tab === "All" || (tab === "Upcoming" ? ["Confirmed", "Pending"].includes(appointment.status) : appointment.status === tab));
  return <div className="table-card appointments-table"><div className="table-title"><div><h3>{role === "Doctor" ? "Appointment queue" : "All appointments"}</h3><span>Manage and review your visits</span></div><button className="icon-button" onClick={() => onModal(role === "Doctor" ? "availability" : "booking")}><Plus size={17} /></button></div><div className="table-tabs">{["All", "Upcoming", "Completed", "Cancelled"].map((item) => <button key={item} className={tab === item ? "selected" : ""} onClick={() => setTab(item)}>{item}</button>)}</div><div className="appointment-list">{filtered.map((item) => <div className="appointment-row" key={item.id}><Avatar initials={item.initials} color={item.color} /><div className="appointment-row-info"><b>{item.doctor}</b><small>{item.specialty} · {item.id}</small></div><div className="appointment-row-date"><b>{item.date}</b><small>{item.time}</small></div><span className="appointment-kind"><Video size={14} /> {item.kind}</span><Status>{item.status}</Status><div className="row-actions">{role === "Doctor" && item.status === "Pending" ? <><button className="approve-action" onClick={() => onStatus(item.id, "Confirmed")} aria-label="Approve">✓</button><button className="reject-action" onClick={() => onStatus(item.id, "Cancelled")} aria-label="Reject">×</button></> : item.status === "Confirmed" ? <><button className="small-action" onClick={() => onNavigate("Video consultation")}>Join <ArrowRight size={13} /></button><button className="small-action" onClick={() => onReschedule(item)}>Reschedule</button></> : item.status === "Pending" ? <button className="small-action" onClick={() => onStatus(item.id, "Cancelled")}>Cancel</button> : null}</div></div>)}{!filtered.length && <EmptyState title="Nothing to show" text="There are no appointments in this category." />}</div></div>;
}

function PageHeading({ eyebrow, title, subtitle, action }) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>{action && <div className="heading-action">{action}</div>}</div>;
}
function EmptyState({ title, text, action }) {
  return <div className="empty-state"><div><CalendarDays size={22} /></div><h3>{title}</h3><p>{text}</p>{action}</div>;
}
function MiniChart() {
  return <div className="mini-chart" aria-label="Appointments trend chart"><div className="chart-grid-lines"><i /><i /><i /></div><svg viewBox="0 0 450 100" preserveAspectRatio="none" role="img" aria-label="Rising weekly trend"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#44b9a2" stopOpacity=".2" /><stop offset="100%" stopColor="#44b9a2" stopOpacity="0" /></linearGradient></defs><path d="M0,76 C25,70 28,73 48,66 S78,62 95,68 S125,52 145,59 S176,67 195,49 S226,56 245,43 S280,51 300,33 S332,43 351,29 S380,39 400,16 S430,23 450,9 L450,100 L0,100 Z" fill="url(#chartFill)" /><path d="M0,76 C25,70 28,73 48,66 S78,62 95,68 S125,52 145,59 S176,67 195,49 S226,56 245,43 S280,51 300,33 S332,43 351,29 S380,39 400,16 S430,23 450,9" fill="none" stroke="#38a991" strokeWidth="3" vectorEffect="non-scaling-stroke" /></svg><div className="chart-labels"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div></div>;
}

function ContactCard({ onSubmit }) {
  return <form className="contact-card" onSubmit={onSubmit}><div className="contact-info"><div className="contact-symbol"><MessageCircle size={23} /></div><h2>How can we help?</h2><p>Our support team is here Monday to Friday, 8am–8pm. We typically respond within one business day.</p><div className="contact-detail"><span><MessageCircle size={16} /></span><div><b>Message our team</b><small>Support for your care journey</small></div></div><div className="contact-detail"><span><ShieldCheck size={16} /></span><div><b>Your privacy matters</b><small>Never include sensitive medical details</small></div></div></div><div className="contact-form"><label>Your name<input name="name" required placeholder="e.g. Olivia Bennett" /></label><label>Email address<input name="email" type="email" required placeholder="you@example.com" /></label><label>How can we help?<textarea name="message" rows="4" required placeholder="Tell us what you need help with..." /></label><Button type="submit">Send message <ArrowRight size={15} /></Button></div></form>;
}

function Modal({ type, selectedDoctor, rescheduleTarget, doctors, patients, availability, role, user, loading, onClose, onLogin, onRegister, onRegisterOpen, onBook, onReschedule, onSaveAvailability, onCreatePrescription, onAddRecord, onAddDepartment, onNotice, onDemo, onLogout, onContact }) {
  const [registerRole, setRegisterRole] = useState(type === "doctor-register" ? "Doctor" : "Patient");
  const isRegister = type === "register" || type === "doctor-register";
  const title = type === "login" ? "Welcome back" : type === "booking" ? "Book an appointment" : type === "reschedule" ? "Reschedule appointment" : type === "record" ? "Add a medical record" : type === "prescription" ? "Create prescription" : type === "contact" ? "Send a message" : type === "availability" ? "Set your availability" : type === "department" ? "Add a department" : type === "account" ? "Your account" : "Create your account";
  const subtitle = type === "login" ? "Sign in to continue to your secure care portal." : type === "booking" ? "Choose your care provider and a time that works for you." : type === "reschedule" ? `Choose a new time for your visit with ${rescheduleTarget?.doctor || "your care provider"}.` : isRegister ? "Join CareBridge for connected, convenient care." : "";
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="modal-close" onClick={onClose} aria-label="Close"><X size={19} /></button><div className="modal-brand"><div className="brand-mark"><HeartPulse size={18} /></div><span>care<span>bridge</span></span></div><h2 id="modal-title">{title}</h2>{subtitle && <p className="modal-subtitle">{subtitle}</p>}
    {type === "login" && <><form className="modal-form" onSubmit={onLogin}><label>Email address<input name="email" type="email" required placeholder="you@example.com" /></label><label>Password<input name="password" type="password" required minLength="10" placeholder="Enter your password" /></label><button type="button" className="forgot-link" onClick={() => onNotice("Contact your organization administrator to reset your password.")}>Forgot password?</button><Button type="submit" className="full-button" disabled={loading}>{loading ? "Signing in..." : "Sign in securely"} <ArrowRight size={16} /></Button></form><div className="modal-separator"><span>or explore a demo portal</span></div><div className="demo-buttons">{["Patient", "Doctor", "Admin"].map((item) => <button key={item} onClick={() => { onDemo(item); onClose(); }}><span className={`demo-dot ${item.toLowerCase()}`} />{item}</button>)}</div><p className="modal-footnote">New to CareBridge? <button onClick={() => onRegisterOpen("register")}>Create an account</button></p></>}
    {isRegister && <form className="modal-form" onSubmit={onRegister}><div className="register-switch"><button type="button" className={registerRole === "Patient" ? "selected" : ""} onClick={() => setRegisterRole("Patient")}>Patient</button><button type="button" className={registerRole === "Doctor" ? "selected" : ""} onClick={() => setRegisterRole("Doctor")}>Doctor</button><input type="hidden" name="role" value={registerRole.toLowerCase()} /></div><div className="form-two"><label>First name<input name="first_name" required placeholder="First name" /></label><label>Last name<input name="last_name" required placeholder="Last name" /></label></div><label>Email address<input name="email" type="email" required placeholder="you@example.com" /></label><label>Password<input name="password" type="password" required minLength="10" placeholder="At least 10 characters" /></label>{registerRole === "Doctor" && <><label>Specialty<select name="specialty" required><option value="">Select specialty</option>{["Cardiology", "Dermatology", "General Practice", "Neurology", "Pediatrics", "Orthopedics"].map((item) => <option key={item}>{item}</option>)}</select></label><p className="form-note"><ShieldCheck size={14} /> Doctor accounts require admin credential approval.</p></>}<Button type="submit" className="full-button" disabled={loading}>{loading ? "Submitting..." : "Create account"} <ArrowRight size={16} /></Button></form>}
    {type === "booking" && <form className="modal-form" onSubmit={onBook}><label>Choose a doctor<select name="doctor" defaultValue={selectedDoctor ? String(selectedDoctor.id) : ""} required><option value="" disabled>Select a specialist</option>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.name} · {doctor.specialty}</option>)}</select></label><div className="form-two"><label>Date<input name="date" type="date" required min={new Date().toISOString().slice(0, 10)} defaultValue={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} /></label><label>Available time<select name="time" required><option value="09:00">9:00 AM</option><option value="10:30">10:30 AM</option><option value="13:00">1:00 PM</option><option value="14:30">2:30 PM</option><option value="16:00">4:00 PM</option></select></label></div><label>Appointment type<select name="kind"><option value="video">Video consultation</option><option value="in-person">In-person visit</option></select></label><div className="booking-note"><ShieldCheck size={16} /><span><b>Secure and private</b><small>Your appointment details are only shared with your care team.</small></span></div><Button type="submit" className="full-button">Confirm appointment <ArrowRight size={16} /></Button></form>}
    {type === "reschedule" && <form className="modal-form" onSubmit={onReschedule}><div className="booking-note"><CalendarDays size={16} /><span><b>{rescheduleTarget?.doctor}</b><small>{rescheduleTarget?.specialty} · Current visit: {rescheduleTarget?.date}, {rescheduleTarget?.time}</small></span></div><div className="form-two"><label>New date<input name="date" type="date" required min={new Date().toISOString().slice(0, 10)} defaultValue={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} /></label><label>Available time<select name="time" required><option value="09:00">9:00 AM</option><option value="10:30">10:30 AM</option><option value="13:00">1:00 PM</option><option value="14:30">2:30 PM</option><option value="16:00">4:00 PM</option></select></label></div><Button type="submit" className="full-button">Save new time <Check size={16} /></Button></form>}
    {type === "record" && <form className="modal-form" onSubmit={onAddRecord}><label>Record title<input name="title" required placeholder="e.g. Recent blood test" /></label><label>Document type<select name="category"><option>Lab results</option><option>Visit summary</option><option>Imaging</option><option>Other document</option></select></label><p className="form-note"><ShieldCheck size={14} /> This demo saves record details only; file upload is not enabled.</p><Button type="submit" className="full-button">Add to medical records <ArrowRight size={16} /></Button></form>}
    {type === "prescription" && <form className="modal-form" onSubmit={onCreatePrescription}><label>Patient<select name="patient_id" defaultValue="" required><option value="" disabled>Select an authorized patient</option>{(user?.demo ? seedPatients : patients).map((patient) => <option key={patient.id} value={patient.id}>{patient.name}</option>)}</select></label><label>Medication and strength<input name="medicine" required maxLength="180" placeholder="e.g. Amoxicillin 500mg" /></label><label>Instructions<textarea name="instructions" required maxLength="1000" rows="3" placeholder="Dosage, frequency and duration" /></label><Button type="submit" className="full-button">Create prescription <FilePlus2 size={16} /></Button></form>}
    {type === "contact" && <form className="modal-form" onSubmit={(event) => { event.preventDefault(); onContact(); }}><label>Your email<input type="email" required placeholder="you@example.com" /></label><label>Message<textarea rows="4" required placeholder="How can we help?" /></label><p className="form-note"><ShieldCheck size={14} /> Please do not include sensitive medical information.</p><Button type="submit" className="full-button">Send securely <ArrowRight size={16} /></Button></form>}
    {type === "availability" && <form className="modal-form" onSubmit={onSaveAvailability}><label>Available days<select name="days" defaultValue={availability.days}><option>Monday – Friday</option><option>Monday – Saturday</option><option>Every day</option></select></label><div className="form-two"><label>Start time<input name="start" type="time" required defaultValue={availability.start} /></label><label>End time<input name="end" type="time" required defaultValue={availability.end} /></label></div><Button type="submit" className="full-button">Save availability <Check size={16} /></Button></form>}
    {type === "department" && <form className="modal-form" onSubmit={onAddDepartment}><label>Department name<input name="name" required maxLength="100" placeholder="e.g. Ophthalmology" /></label><label>Department description<textarea rows="3" placeholder="Describe this care specialty" /></label><Button type="submit" className="full-button">Add department <Plus size={16} /></Button></form>}
    {type === "account" && <div className="account-modal"><div className="account-user"><Avatar initials={role === "Patient" ? "OB" : role === "Doctor" ? "AC" : "PA"} color={role === "Doctor" ? "lavender" : role === "Admin" ? "sand" : "mint"} size="large" /><div><b>{user?.name || "CareBridge user"}</b><small>{role} portal{user?.demo ? " · Demo workspace" : ""}</small></div></div>{user?.demo && <><label className="account-label">Switch demo role</label><div className="role-picker">{["Patient", "Doctor", "Admin"].map((item) => <button key={item} className={role === item ? "selected" : ""} onClick={() => { onDemo(item); onClose(); }}>{item}</button>)}</div></>}<Button variant="outline" className="full-button logout-button" onClick={() => { onLogout(); onClose(); }}><LogOut size={16} /> Sign out</Button></div>}
  </section></div>;
}
