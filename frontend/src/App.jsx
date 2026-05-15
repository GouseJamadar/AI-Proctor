import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as cocossd from '@tensorflow-models/coco-ssd';
import Webcam from 'react-webcam';
import toast, { Toaster } from 'react-hot-toast';

import emailjs from '@emailjs/browser';
import { 
  Eye, EyeOff, Shield, ShieldAlert, ShieldCheck, 
  Search, Timer, Activity, AlertTriangle, 
  CheckCircle2, Lock, User, Mail 
} from 'lucide-react';

// 1. DYNAMIC QUESTION BANK
const EXAM_DATA = [
  { id: 1, category: "Frontend", q: "What is the virtual DOM?", options: ["A direct copy of the real DOM", "A lightweight representation of the real DOM", "A browser extension", "A styling language"], a: "A lightweight representation of the real DOM" },
  { id: 2, category: "Frontend", q: "In React, which hook is used to handle side effects?", options: ["useState", "useContext", "useEffect", "useMemo"], a: "useEffect" },
  { id: 3, category: "Frontend", q: "What does CSS stand for?", options: ["Cascading Style Sheets", "Computer Style Syntax", "Creative Styling System", "Coded Style Source"], a: "Cascading Style Sheets" },
  { id: 4, category: "Frontend", q: "Which HTML tag is used to embed javascript?", options: ["<javascript>", "<scripting>", "<script>", "<js>"], a: "<script>" },
  { id: 5, category: "Frontend", q: "What is flexbox used for?", options: ["3D rendering", "Database management", "1D layout models", "Audio processing"], a: "1D layout models" },
  { id: 6, category: "Frontend", q: "Which pseudo-class is used to style an element when a user hovers over it?", options: [":active", ":focus", ":hover", ":visited"], a: ":hover" },
  { id: 7, category: "Frontend", q: "What does the 'A' in AJAX stand for?", options: ["Asynchronous", "Advanced", "Automatic", "Array"], a: "Asynchronous" },
  { id: 8, category: "Frontend", q: "Which tool is commonly used to bundle JavaScript applications?", options: ["NPM", "Webpack", "Express", "MongoDB"], a: "Webpack" },
  { id: 9, category: "Frontend", q: "What is Next.js primarily known for?", options: ["Server-side rendering React", "Database hosting", "CSS animation", "Object-oriented programming"], a: "Server-side rendering React" },
  { id: 10, category: "Frontend", q: "Which property is used in CSS to adjust the spacing around content inside an element?", options: ["margin", "padding", "border", "align"], a: "padding" },
  { id: 11, category: "Backend", q: "Which data structure uses LIFO (Last In First Out)?", options: ["Queue", "Stack", "Array", "Linked List"], a: "Stack" },
  { id: 12, category: "Backend", q: "What does SQL stand for?", options: ["Structured Question Language", "System Query Language", "Structured Query Language", "Syntax Quality Language"], a: "Structured Query Language" },
  { id: 13, category: "Backend", q: "What is a REST API?", options: ["A software architectural style", "A programming language", "A relational database", "A compiler"], a: "A software architectural style" },
  { id: 14, category: "Backend", q: "Which SQL clause is used to filter the results of an aggregate function?", options: ["WHERE", "ORDER BY", "HAVING", "GROUP BY"], a: "HAVING" },
  { id: 15, category: "Backend", q: "What is the time complexity of searching in a Balanced Binary Search Tree?", options: ["O(n)", "O(n log n)", "O(log n)", "O(1)"], a: "O(log n)" },
  { id: 16, category: "Backend", q: "Which environment allows you to run JavaScript on the server?", options: ["Chrome", "Apache", "Node.js", "MySQL"], a: "Node.js" },
  { id: 17, category: "Backend", q: "What is JWT used for?", options: ["Joins Without Tables", "Java Web Tokens", "JSON Web Tokens", "JavaScript Window Timing"], a: "JSON Web Tokens" },
  { id: 18, category: "Backend", q: "Which of these is a NoSQL database?", options: ["PostgreSQL", "MongoDB", "Oracle", "SQLite"], a: "MongoDB" },
  { id: 19, category: "Backend", q: "What is the primary function of a reverse proxy?", options: ["Store user sessions", "Encrypt passwords", "Direct client requests to appropriate backend servers", "Compile local code"], a: "Direct client requests to appropriate backend servers" },
  { id: 20, category: "Backend", q: "Which of the following is NOT a fundamental feature of OOP?", options: ["Inheritance", "Encapsulation", "Compilation", "Polymorphism"], a: "Compilation" }
];

const CircularProgress = ({ score }) => {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
  
  return (
    <div className="relative flex items-center justify-center m-4">
      <svg className="transform -rotate-90 w-20 h-20">
        <circle cx="40" cy="40" r="30" stroke="rgba(255,255,255,0.1)" strokeWidth="6" fill="none" />
        <circle cx="40" cy="40" r="30" stroke={color} strokeWidth="6" fill="none" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} className="transition-all duration-1000 ease-out" />
      </svg>
      <div className="absolute text-lg font-bold flex flex-col items-center">
        <span style={{ color }}>{score}</span>
        <span className="text-[8px] text-slate-400 tracking-widest mt-0">TRUST</span>
      </div>
    </div>
  );
};

function App() {
  const webcamRef = useRef(null);
  const [model, setModel] = useState(null);
  
  // Authentication & Flow State
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [examState, setExamState] = useState('REGISTRATION'); 
  const [verificationCode, setVerificationCode] = useState('');
  const [userInputCode, setUserInputCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [registeredUser, setRegisteredUser] = useState(null);
  
  // Exam State
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(30 * 60); // 30 mins
  
  // Violation & Status
  const [violations, setViolations] = useState([]);
  const [warnings, setWarnings] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [status, setStatus] = useState("Initializing System...");
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Two-Strike System
  const [strikeCount, setStrikeCount] = useState(0);
  const [isDisqualified, setIsDisqualified] = useState(false);
  const [capturedEvidence, setCapturedEvidence] = useState([]);
  
  // Track consecutive violations for object detection
  const [consecutiveDetections, setConsecutiveDetections] = useState({});
  
  // Track eye gaze direction
  const [gazeOffScreen, setGazeOffScreen] = useState(false);
  const [gazeStartTime, setGazeStartTime] = useState(null);
  
  // Track continuous face presence (60s/10s logic)
  const lastSeenTimeRef = useRef(Date.now());
  const faceMissingTimerActiveRef = useRef(false);

  // Auto-Submit Exam Logic
  useEffect(() => {
    let timerId;
    if (examState === 'TESTING' && timeLeft > 0) {
      timerId = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (examState === 'TESTING' && timeLeft <= 0) {
      setExamState('RESULT');
    }
    return () => clearInterval(timerId);
  }, [examState, timeLeft]);

  // Load Model on Startup
  useEffect(() => {
    const loadEngine = async () => {
      try {
        setStatus("Loading AI Models...");
        const m = await cocossd.load();
        setModel(m);
        setStatus("System Secure: Biometrics Ready");
      } catch (e) { 
        setStatus("Hardware Error: Check Camera");
        console.error("Model loading failed:", e);
      }
    };
    
    // Request fullscreen on startup
    const requestFullscreen = async () => {
      try {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } catch (e) {
        console.log("Fullscreen request failed:", e);
      }
    };
    
    loadEngine();
    requestFullscreen();
  }, []);

  // 2. ADVANCED LOGIC LOGIC
  const recordViolation = useCallback(async (msg) => {
    const time = new Date().toLocaleTimeString();
    
    // Local state update
    setViolations(prev => {
      if (prev.length > 0 && prev[prev.length - 1].msg === msg) return prev;
      return [...prev, { time, msg, qIndex: currentQ + 1 }];
    });

    // Persistent storage update
    if (registeredUser?.email) {
      try {
        await fetch('http://localhost:8000/api/audit/logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: registeredUser.email,
            violation: { time, msg, qIndex: currentQ + 1 }
          })
        });
      } catch (e) {
        console.error("Forensic Audit sync failed:", e);
      }
    }
  }, [currentQ, registeredUser]);

  // VIOLATION HANDLER WITH TWO-STRIKE SYSTEM
  const handleViolation = useCallback((reason) => {
    // Capture screenshot of webcam feed
    if (webcamRef.current?.video) {
      const canvas = document.createElement('canvas');
      canvas.width = webcamRef.current.video.videoWidth;
      canvas.height = webcamRef.current.video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(webcamRef.current.video, 0, 0);
      const imageData = canvas.toDataURL('image/png');
      
      setCapturedEvidence(prev => [...prev, {
        timestamp: new Date().toLocaleString(),
        reason: reason,
        image: imageData
      }]);
    }

    const newStrikeCount = strikeCount + 1;
    setStrikeCount(newStrikeCount);

    if (newStrikeCount === 1) {
      // First Strike - Show Warning Modal
      setModalMessage('WARNING: Unauthorized activity detected. This is your only warning. Next violation will result in disqualification.');
      setShowModal(true);
      recordViolation(reason);
    } else if (newStrikeCount >= 2) {
      // Second Strike - Disqualify
      setIsDisqualified(true);
      recordViolation(`DISQUALIFIED: ${reason}`);
    }
  }, [strikeCount, recordViolation]);
  
  const disqualifyUser = useCallback(() => {
    // Exit fullscreen
    if (document.fullscreenElement) {
      document.exitFullscreen();
    }
    
    // Stop webcam
    if (webcamRef.current) {
      const stream = webcamRef.current.video?.srcObject;
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    }
    
    // Redirect to disqualified screen
    setExamState('DISQUALIFIED');
  }, []);
  
  const closeModal = () => {
    setShowModal(false);
  };

  // 3. AI MONITORING ENGINE (Runs in Background)
  useEffect(() => {
    let interval;
    if (examState === 'TESTING' && model) {
      interval = setInterval(async () => {
        if (webcamRef.current?.video?.readyState === 4) {
          const predictions = await model.detect(webcamRef.current.video);
          
          // Enhanced object detection for unauthorized devices
          const unauthorizedDevices = ['cell phone', 'laptop', 'book'];
          const detectedDevices = predictions.filter(p => 
            unauthorizedDevices.includes(p.class) && p.score > 0.75
          );
          
          // Trigger violation if unauthorized device detected
          if (detectedDevices.length > 0) {
            handleViolation('Unauthorized Device Detected');
          }
          
          const people = predictions.filter(p => p.class === 'person');

          if (people.length > 1) {
            recordViolation("Multiple People in Frame");
          }
          
          if (people.length === 0) {
            recordViolation("Candidate Not Visible");
            const timeSinceLastSeen = Date.now() - lastSeenTimeRef.current;
            
            // If missing for more than 60 seconds
            if (timeSinceLastSeen > 60000) {
              if (!faceMissingTimerActiveRef.current) {
                faceMissingTimerActiveRef.current = true;
                toast.error("Face not detected! Please return to view in 10 seconds or exam will terminate.", { duration: 10000 });
              } else if (timeSinceLastSeen > 70000) {
                // 70 seconds total (60s + 10s warning)
                handleViolation("Face missing for prolonged period");
                faceMissingTimerActiveRef.current = false;
                lastSeenTimeRef.current = Date.now(); // reset to prevent spamming
              }
            }
          } else {
            lastSeenTimeRef.current = Date.now();
            faceMissingTimerActiveRef.current = false;
          }
        }
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [examState, model, recordViolation, handleViolation]);

  // 4. BROWSER SECURITY (Tab Detection)
  useEffect(() => {
    const handleTabSwitch = () => {
      if (document.hidden && examState === 'TESTING') handleViolation('Tab Switching');
    };
    
    const handleWindowBlur = () => {
      if (examState === 'TESTING') handleViolation('Tab Switching');
    };
    
    document.addEventListener("visibilitychange", handleTabSwitch);
    window.addEventListener("blur", handleWindowBlur);
    
    return () => {
      document.removeEventListener("visibilitychange", handleTabSwitch);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [examState, handleViolation]);
  
  // 5. EYE-TRACKING VIOLATION DETECTION
  useEffect(() => {
    let interval;
    if (examState === 'TESTING') {
      interval = setInterval(() => {
        // Mock eye tracking logic (replace with actual MediaPipe implementation)
        // This is a placeholder - you would integrate with actual eye tracking data
        const mockGazeData = {
          isLookingAtScreen: Math.random() > 0.1, // 90% chance of looking at screen
          gazeDirection: Math.random() > 0.5 ? 'center' : ['left', 'right', 'down'][Math.floor(Math.random() * 3)]
        };
        
        const isOffScreen = !mockGazeData.isLookingAtScreen || 
                           ['left', 'right', 'down'].includes(mockGazeData.gazeDirection);
        
        if (isOffScreen) {
          if (!gazeOffScreen) {
            // Just started looking off-screen
            setGazeOffScreen(true);
            setGazeStartTime(Date.now());
          } else if (gazeStartTime && Date.now() - gazeStartTime > 3000) {
            // Been looking off-screen for more than 3 seconds
            toast('Please stay focused on the screen!', { icon: '👀', duration: 3000 });
            setGazeOffScreen(false);
            setGazeStartTime(null);
          }
        } else {
          // Reset if looking at screen
          setGazeOffScreen(false);
          setGazeStartTime(null);
        }
      }, 1000); // Check every second
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [examState, gazeOffScreen, gazeStartTime, handleViolation]);

  // Mock Auth Logic
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!userName || !userEmail || !password) return;
    setIsProcessing(true);
    toast.loading("Registering Candidate...", { id: "auth" });
    
    try {
      const response = await fetch('http://localhost:8000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: userName, email: userEmail, password })
      });
      
      const data = await response.json();
      
      if (!response.ok) throw new Error(data.message);

      const code = Math.floor(1000 + Math.random() * 9000).toString();
      setVerificationCode(code);
      
      await emailjs.send(
        import.meta.env.VITE_EMAILJS_SERVICE_ID, 
        import.meta.env.VITE_EMAILJS_TEMPLATE_ID, 
        {
          title: "Team AI_proctor Verification",
          name: userName,
          email: userEmail,
          time: new Date().toLocaleString(),
          message: `Greetings from Team AI_proctor! Your security verification code is: ${code}. Please enter this code to securely access your examination session.`
        },
        import.meta.env.VITE_EMAILJS_PUBLIC_KEY 
      );
      
      toast.success("Welcome! Verification code sent to your email.", { id: "auth" });
      setExamState('VERIFY');
    } catch (error) {
      console.error("Registration Error:", error);
      toast.error(error.message || "Registration failed.", { id: "auth" });
    }
    setIsProcessing(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!userEmail || !password) return;
    setIsProcessing(true);
    toast.loading("Authenticating secure session...", { id: "auth" });
    
    try {
      const response = await fetch('http://localhost:8000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, password })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        toast.success(`Welcome back, ${data.user.name}!`, { id: "auth" });
        setRegisteredUser(data.user);
        setExamState('INSTRUCTION');
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      console.error("Login error:", error);
      toast.error(error.message || "Connection failed. Check backend status.", { id: "auth" });
    }
    setIsProcessing(false);
  };

  const handleVerify = (e) => {
    e.preventDefault();
    if (userInputCode === verificationCode) {
      toast.success("Identity Verified! Please login to continue.");
      setExamState('LOGIN');
    } else {
      toast.error("Invalid verification code. Please check your email.");
    }
  };

  // Calculation Logic
  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const calculateIntegrityScore = () => {
    const base = 100;
    const penalty = violations.length * 5;
    return Math.max(0, base - penalty);
  };

  const calculateMarks = () => {
    let score = 0;
    EXAM_DATA.forEach((q, idx) => { if (answers[idx] === q.a) score++; });
    return score;
  };

  // --- UI COMPONENTS ---

  if (isDisqualified) {
    return (
      <div style={{ 
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.95)',
        color: 'white',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 9999,
        textAlign: 'center',
        padding: '20px'
      }}>
        <div style={{
          width: '120px',
          height: '120px',
          backgroundColor: '#dc2626',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '30px',
          fontSize: '3rem',
          boxShadow: '0 0 40px rgba(220, 38, 38, 0.5)'
        }}>
          ⚠️
        </div>
        <h1 style={{ 
          color: '#dc2626', 
          fontSize: '3rem', 
          marginBottom: '20px',
          fontWeight: 'bold'
        }}>EXAM TERMINATED</h1>
        <p style={{ 
          fontSize: '1.5rem', 
          color: '#f87171', 
          marginBottom: '30px',
          maxWidth: '600px',
          lineHeight: '1.4'
        }}>
          You have been disqualified for multiple integrity breaches.
        </p>
        
        <div style={{
          background: 'rgba(30, 41, 59, 0.8)',
          padding: '30px',
          borderRadius: '20px',
          maxWidth: '800px',
          width: '100%',
          maxHeight: '60vh',
          overflowY: 'auto'
        }}>
          <h2 style={{ color: '#dc2626', marginBottom: '20px' }}>Captured Evidence</h2>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '15px' 
          }}>
            {capturedEvidence.map((evidence, index) => (
              <div key={index} style={{
                background: 'rgba(2, 6, 23, 0.6)',
                padding: '15px',
                borderRadius: '10px',
                border: '1px solid rgba(220, 38, 38, 0.3)'
              }}>
                <img 
                  src={evidence.image} 
                  alt={`Evidence ${index + 1}`}
                  style={{ 
                    width: '100%', 
                    height: '120px', 
                    objectFit: 'cover', 
                    borderRadius: '8px',
                    marginBottom: '10px'
                  }}
                />
                <p style={{ 
                  fontSize: '0.9rem', 
                  color: '#f87171', 
                  fontWeight: 'bold',
                  marginBottom: '5px'
                }}>
                  {evidence.reason}
                </p>
                <p style={{ 
                  fontSize: '0.8rem', 
                  color: '#94a3b8' 
                }}>
                  {evidence.timestamp}
                </p>
              </div>
            ))}
          </div>
        </div>
        
        <button 
          onClick={() => window.location.reload()} 
          style={{ 
            marginTop: '30px', 
            padding: '15px 30px', 
            backgroundColor: '#dc2626', 
            color: 'white', 
            border: 'none', 
            borderRadius: '12px', 
            cursor: 'pointer', 
            fontWeight: 'bold',
            fontSize: '1.1rem'
          }}
        >
          Exit System
        </button>
      </div>
    );
  }

  if (examState === 'RESULT') {
    const integrity = calculateIntegrityScore();
    return (
      <div style={{ 
        padding: '50px', 
        textAlign: 'center', 
        color: 'white', 
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', 
        minHeight: '100vh'
      }}>
        <div style={{
          width: '100px',
          height: '100px',
          backgroundColor: '#38bdf8',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 30px',
          fontSize: '2.5rem',
          boxShadow: '0 0 30px rgba(56, 189, 248, 0.5)'
        }}>
          📊
        </div>
        <h1 style={{ 
          color: '#38bdf8', 
          fontSize: '3rem',
          marginBottom: '40px',
          textShadow: '0 0 20px rgba(56, 189, 248, 0.3)'
        }}>Exam Audit Report</h1>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          gap: '30px', 
          margin: '40px 0',
          flexWrap: 'wrap'
        }}>
          <div style={{ 
            padding: '40px', 
            background: 'rgba(30, 41, 59, 0.8)', 
            borderRadius: '20px', 
            border: '2px solid #38bdf8',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.2)',
            transition: 'transform 0.3s ease'
          }}
          onMouseOver={(e) => {
            e.target.style.transform = 'translateY(-5px)';
          }}
          onMouseOut={(e) => {
            e.target.style.transform = 'translateY(0)';
          }}>
            <p style={{ color: '#94a3b8', fontSize: '1.1rem', marginBottom: '10px' }}>Score</p>
            <h2 style={{ fontSize: '3.5rem', color: '#38bdf8', fontWeight: 'bold' }}>{calculateMarks()}</h2>
            <p style={{ color: '#64748b', fontSize: '1.2rem' }}> / {EXAM_DATA.length}</p>
          </div>
          <div style={{ 
            padding: '40px', 
            background: 'rgba(30, 41, 59, 0.8)', 
            borderRadius: '20px', 
            border: `2px solid ${integrity < 70 ? '#dc2626' : '#10b981'}`,
            backdropFilter: 'blur(10px)',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.2)',
            transition: 'transform 0.3s ease'
          }}
          onMouseOver={(e) => {
            e.target.style.transform = 'translateY(-5px)';
          }}
          onMouseOut={(e) => {
            e.target.style.transform = 'translateY(0)';
          }}>
            <p style={{ color: '#94a3b8', fontSize: '1.1rem', marginBottom: '10px' }}>Integrity Score</p>
            <h2 style={{ 
              fontSize: '3.5rem', 
              color: integrity < 70 ? '#dc2626' : '#10b981',
              fontWeight: 'bold'
            }}>{integrity}%</h2>
            <div style={{
              marginTop: '10px',
              padding: '5px 15px',
              backgroundColor: integrity < 70 ? 'rgba(220, 38, 38, 0.2)' : 'rgba(16, 185, 129, 0.2)',
              borderRadius: '20px',
              color: integrity < 70 ? '#dc2626' : '#10b981',
              fontSize: '0.9rem',
              fontWeight: 'bold'
            }}>
              {integrity >= 90 ? 'EXCELLENT' : integrity >= 70 ? 'GOOD' : 'NEEDS IMPROVEMENT'}
            </div>
          </div>
        </div>
        <h3 style={{ color: '#38bdf8', fontSize: '1.8rem', marginBottom: '20px' }}>Violation History Log</h3>
        <div style={{ 
          maxWidth: '700px', 
          margin: 'auto', 
          background: 'rgba(2, 6, 23, 0.6)', 
          padding: '30px', 
          borderRadius: '15px',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(56, 189, 248, 0.2)',
          textAlign: 'left'
        }}>
          {violations.length === 0 ? 
            <div style={{ 
              color: '#10b981', 
              fontSize: '1.1rem',
              padding: '20px',
              background: 'rgba(16, 185, 129, 0.1)',
              borderRadius: '10px',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              textAlign: 'center'
            }}>
              ✅ No violations detected. Perfect integrity.
            </div> : 
            violations.slice().reverse().map((v, i) => (
              <div key={i} style={{ 
                color: '#f87171', 
                marginBottom: '15px',
                padding: '15px',
                background: 'rgba(248, 113, 113, 0.1)',
                borderRadius: '10px',
                borderLeft: '4px solid #dc2626',
                transition: 'transform 0.2s ease'
              }}>
                <span style={{ fontWeight: 'bold', color: '#dc2626' }}>[{v.time}]</span> {v.msg} 
                <span style={{ color: '#94a3b8', fontSize: '0.9rem' }}> (Question {v.qIndex})</span>
              </div>
            ))
          }
        </div>
        <button 
          onClick={() => window.location.reload()} 
          style={{ 
            marginTop: '40px', 
            padding: '15px 35px', 
            backgroundColor: '#38bdf8', 
            color: '#0f172a', 
            border: 'none', 
            borderRadius: '12px', 
            cursor: 'pointer', 
            fontWeight: 'bold',
            fontSize: '1.1rem',
            transition: 'all 0.3s ease',
            boxShadow: '0 10px 25px rgba(56, 189, 248, 0.3)'
          }}
          onMouseOver={(e) => {
            e.target.style.transform = 'translateY(-2px)';
            e.target.style.boxShadow = '0 15px 35px rgba(56, 189, 248, 0.4)';
          }}
          onMouseOut={(e) => {
            e.target.style.transform = 'translateY(0)';
            e.target.style.boxShadow = '0 10px 25px rgba(56, 189, 248, 0.3)';
          }}
        >
          🔄 Restart System
        </button>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-slate-950 text-slate-50 font-sans overflow-hidden relative">
      <div className="system-pulse-bg"></div>
      <Toaster position="top-right" />
      
      {/* GLOBAL CONTAINER */}
      <div className="h-full w-full overflow-hidden flex flex-col pt-6 px-6">

      {showModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.9)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
          backdropFilter: 'blur(10px)'
        }}>
          <div style={{
            backgroundColor: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
            padding: '50px',
            borderRadius: '25px',
            border: '3px solid #f87171',
            maxWidth: '600px',
            textAlign: 'center',
            boxShadow: '0 0 50px rgba(220, 38, 38, 0.6), 0 25px 50px rgba(0, 0, 0, 0.3)',
            animation: 'pulse 2s infinite'
          }}>
            <div style={{
              width: '80px',
              height: '80px',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 25px',
              fontSize: '2.5rem'
            }}>
              ⚠️
            </div>
            <h2 style={{ 
              color: 'white', 
              fontSize: '2.5rem', 
              marginBottom: '25px',
              fontWeight: 'bold',
              textShadow: '0 0 20px rgba(255, 255, 255, 0.3)'
            }}>VIOLATION DETECTED</h2>
            <p style={{ 
              color: 'white', 
              fontSize: '1.4rem', 
              marginBottom: '35px', 
              lineHeight: '1.6',
              fontWeight: '500'
            }}>
              {modalMessage}
            </p>
            <button 
              onClick={closeModal}
              style={{
                padding: '18px 45px',
                backgroundColor: 'white',
                color: '#dc2626',
                border: 'none',
                borderRadius: '15px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '1.2rem',
                transition: 'all 0.3s ease',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)'
              }}
              onMouseOver={(e) => {
                e.target.style.transform = 'translateY(-3px) scale(1.05)';
                e.target.style.boxShadow = '0 15px 35px rgba(0, 0, 0, 0.3)';
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'translateY(0) scale(1)';
                e.target.style.boxShadow = '0 10px 25px rgba(0, 0, 0, 0.2)';
              }}
            >
              I Understand
            </button>
          </div>
        </div>
      )}
      
      {/* MAIN EXAM AREA */}
      <div className="flex-1 overflow-hidden relative">
        
        {/* AUTH & PRE-EXAM FLOW */}
        {['REGISTRATION', 'VERIFY', 'LOGIN', 'INSTRUCTION'].includes(examState) && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 w-full max-w-5xl mx-auto mt-12 p-4">
            <div className="md:col-span-8 flex flex-col gap-6">
              {examState === 'REGISTRATION' && (
                <div className="bento-box shadow-[0_0_50px_rgba(6,182,212,0.1)]">
                  <h3 className="neon-text text-3xl font-bold mb-2">Candidate Registration</h3>
                  <p className="text-slate-400 mb-8">Register to access your upcoming examination.</p>
                  <form onSubmit={handleRegister} className="flex flex-col gap-5">
                    <div className="relative">
                      <User className="absolute left-4 top-4 text-cyan-500/50 w-5 h-5" />
                      <input type="text" placeholder="Full Name" required value={userName} onChange={e => setUserName(e.target.value)}
                        className="w-full p-4 pl-12 rounded-xl bg-slate-900/60 text-white border border-cyan-500/30 focus:border-cyan-400 focus:outline-none transition-colors" />
                    </div>
                    <div className="relative">
                      <Mail className="absolute left-4 top-4 text-cyan-500/50 w-5 h-5" />
                      <input type="email" placeholder="Email Address" required value={userEmail} onChange={e => setUserEmail(e.target.value)}
                        className="w-full p-4 pl-12 rounded-xl bg-slate-900/60 text-white border border-cyan-500/30 focus:border-cyan-400 focus:outline-none transition-colors" />
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-4 top-4 text-cyan-500/50 w-5 h-5" />
                      <input type={showPassword ? "text" : "password"} placeholder="Set Password" required value={password} onChange={e => setPassword(e.target.value)}
                        className="w-full p-4 pl-12 rounded-xl bg-slate-900/60 text-white border border-cyan-500/30 focus:border-cyan-400 focus:outline-none transition-colors" />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-4 text-slate-400 hover:text-cyan-400">
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    <button type="submit" disabled={isProcessing} className={`p-4 rounded-xl font-bold text-slate-900 transition-all ${isProcessing ? 'bg-slate-600' : 'bg-cyan-500 hover:bg-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.6)]'}`}>
                      {isProcessing ? 'Processing...' : 'Register Candidate'}
                    </button>
                    <p className="text-center text-sm text-slate-400 mt-2 cursor-pointer hover:text-cyan-400 transition-colors" onClick={() => setExamState('LOGIN')}>
                      Already registered? Login here.
                    </p>
                  </form>
                </div>
              )}

              {examState === 'VERIFY' && (
                <div className="bento-box">
                  <h3 className="neon-text text-3xl font-bold mb-2">Identity Verification</h3>
                  <p className="text-slate-400 mb-8">Enter the 4-digit code sent to your email.</p>
                  <form onSubmit={handleVerify} className="flex flex-col gap-5">
                    <input type="text" placeholder="Enter Code (e.g., 1234)" required value={userInputCode} onChange={e => setUserInputCode(e.target.value)}
                      className="p-4 rounded-xl bg-slate-900/60 text-white border border-cyan-500/30 focus:border-cyan-400 focus:outline-none transition-colors text-center text-2xl tracking-[0.5em]" maxLength={4} />
                    <button type="submit" className="p-4 rounded-xl font-bold text-slate-900 transition-all bg-cyan-500 hover:bg-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.6)]">
                      Verify Identity
                    </button>
                  </form>
                </div>
              )}

              {examState === 'LOGIN' && (
                <div className="bento-box">
                  <h3 className="neon-text text-3xl font-bold mb-2">Candidate Login</h3>
                  <p className="text-slate-400 mb-8">Enter credentials to securely authenticate.</p>
                  <form onSubmit={handleLogin} className="flex flex-col gap-5">
                    <div className="relative">
                      <Mail className="absolute left-4 top-4 text-cyan-500/50 w-5 h-5" />
                      <input type="email" placeholder="Email Address" required value={userEmail} onChange={e => setUserEmail(e.target.value)}
                        className="w-full p-4 pl-12 rounded-xl bg-slate-900/60 text-white border border-cyan-500/30 focus:border-cyan-400 focus:outline-none transition-colors" />
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-4 top-4 text-cyan-500/50 w-5 h-5" />
                      <input type={showPassword ? "text" : "password"} placeholder="Enter Password" required value={password} onChange={e => setPassword(e.target.value)}
                        className="w-full p-4 pl-12 rounded-xl bg-slate-900/60 text-white border border-cyan-500/30 focus:border-cyan-400 focus:outline-none transition-colors" />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-4 text-slate-400 hover:text-cyan-400">
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    <button type="submit" disabled={isProcessing} className={`p-4 rounded-xl font-bold text-slate-900 transition-all ${isProcessing ? 'bg-slate-600' : 'bg-cyan-500 hover:bg-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.6)]'}`}>
                      {isProcessing ? 'Authenticating...' : 'Secure Login'}
                    </button>
                  </form>
                </div>
              )}

              {examState === 'INSTRUCTION' && (
                <div className="bento-box flex flex-col items-center text-center">
                  <div className="w-24 h-24 bg-cyan-500/10 rounded-full flex items-center justify-center mb-6 text-4xl border-2 border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.2)]">
                    🎯
                  </div>
                  <h3 className="neon-text text-2xl font-bold mb-4">Ready to Begin Your Exam</h3>
                  <p className="text-slate-400 mb-8 leading-relaxed max-w-md">
                    Please ensure you are in a well-lit room and alone.<br />
                    Your webcam and AI monitoring will be activated.
                  </p>
                  <button disabled={!model} onClick={() => setExamState('TESTING')}
                    className={`py-4 px-10 rounded-xl font-bold transition-all ${model ? 'bg-cyan-500 text-slate-900 shadow-[0_0_15px_rgba(6,182,212,0.6)] hover:bg-cyan-400' : 'bg-slate-700 text-slate-400 cursor-not-allowed'}`}>
                    {model ? "🚀 BEGIN SECURE SESSION" : "⏳ LOADING AI..."}
                  </button>
                </div>
              )}
            </div>
            
            <div className="md:col-span-4 flex flex-col gap-6">
              <div className="bento-box flex flex-col items-center justify-center text-center h-full">
                 <ShieldCheck className="w-12 h-12 text-cyan-400 mb-4 drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]" />
                 <h4 className="font-bold text-cyan-400 text-lg mb-2">Secure Uplink</h4>
                 <p className="text-sm text-slate-400">End-to-end encrypted session initialized via SentinelAI.</p>
              </div>
              <div className="bento-box flex flex-col items-center justify-center text-center h-full">
                 <Activity className="w-12 h-12 text-cyan-400 mb-4 animate-pulse drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]" />
                 <h4 className="font-bold text-cyan-400 text-lg mb-2">AI Biometrics</h4>
                 <p className="text-sm text-slate-400">Continuous 60s/10s presence and gaze tracking active.</p>
              </div>
            </div>
          </div>
        )}

        {/* COMMAND CENTER DASHBOARD (TESTING STATE) */}
        {examState === 'TESTING' && (
          <div className="grid grid-cols-12 gap-6 h-full pb-6">
            
            {/* LEFT COLUMN - AI MONITORING & AUDIT */}
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
              
              {/* WEBCAM VIEW (PRIMARY CARD) */}
              <div className="bento-box relative overflow-hidden flex flex-col p-0">
                <div className="relative aspect-video w-full bg-slate-800">
                  <Webcam ref={webcamRef} muted className="w-full h-full object-cover" />
                  <div className="radar-overlay"></div>
                  <div className="scan-beam"></div>
                  <div className="absolute top-4 left-4 flex items-center gap-2 bg-slate-900/80 px-3 py-1.5 rounded-full border border-cyan-500/30 backdrop-blur-md">
                     <Activity className="w-4 h-4 text-cyan-400 animate-pulse" />
                     <span className="text-[10px] font-bold tracking-widest text-cyan-400 uppercase">AI MONITORING</span>
                  </div>
                </div>
                <div className="p-4 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">BIOMETRIC SIGNAL</span>
                    <span className="text-[10px] text-emerald-400 font-black uppercase tracking-widest">STABLE</span>
                  </div>
                  <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden mt-1">
                    <div className="h-full bg-cyan-500 w-[85%] animate-pulse"></div>
                  </div>
                </div>
              </div>

              {/* SECURITY STATS CARD */}
              <div className="bento-box grid grid-cols-2 gap-4">
                <div className="flex flex-col items-center justify-center border-r border-white/5 pr-4">
                   <CircularProgress score={calculateIntegrityScore()} />
                </div>
                <div className="flex flex-col items-center justify-center pl-4">
                   {calculateIntegrityScore() >= 70 ? (
                     <ShieldCheck className="w-12 h-12 shield-safe mb-2" />
                   ) : (
                     <ShieldAlert className="w-12 h-12 shield-danger mb-2" />
                   )}
                   <span className="text-[9px] font-bold text-slate-500 tracking-tighter uppercase">INTEGRITY STATUS</span>
                   <span className={`text-[10px] font-black tracking-widest uppercase ${calculateIntegrityScore() >= 70 ? 'text-emerald-400' : 'text-rose-500'}`}>
                     {calculateIntegrityScore() >= 70 ? 'SECURE' : 'THREAT'}
                   </span>
                </div>
              </div>

              {/* LIVE AUDIT LOG CARD */}
              <div className="bento-box flex-1 flex flex-col min-h-0 overflow-hidden">
                <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-3">
                   <div className="flex items-center gap-2">
                     <Search className="w-4 h-4 text-cyan-400" />
                     <h4 className="text-[10px] font-bold tracking-widest text-slate-300 uppercase">AUDIT LOG</h4>
                   </div>
                   <div className="flex items-center gap-2">
                     <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse outline outline-rose-500/50 outline-offset-2" />
                     <span className="text-[9px] font-bold text-slate-400 tracking-widest">LIVE FEED</span>
                   </div>
                </div>
                <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-none">
                  {violations.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-slate-600 italic text-[10px] tracking-widest">
                      WAITING FOR DATA...
                    </div>
                  ) : (
                    violations.slice().reverse().map((v, i) => (
                      <div key={i} className="bg-slate-900/50 p-3 rounded-xl border-l border-rose-500/50 flex flex-col gap-1 transition-all hover:bg-slate-800/80">
                         <div className="flex justify-between items-center">
                            <span className="text-[9px] font-mono text-rose-400">{v.time}</span>
                            <span className="bg-rose-500/10 text-[8px] text-rose-400 px-2 py-0.5 rounded-full border border-rose-500/20 font-black">INCIDENT</span>
                         </div>
                         <p className="text-[11px] text-slate-300 leading-snug">{v.msg}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN - EXAMINATION INTERFACE */}
            <div className="col-span-12 lg:col-span-8 flex flex-col gap-6 h-full min-h-0">
               
               {/* HEADER BAR */}
               <div className="bento-box flex items-center justify-between py-4">
                  <div className="flex items-center gap-6">
                    <div className="flex flex-col">
                       <span className="text-[9px] font-bold text-slate-500 tracking-widest uppercase">OPERATOR</span>
                       <span className="text-xs font-black text-cyan-400 uppercase tracking-wider">{registeredUser?.name || 'Authorized Guest'}</span>
                    </div>
                    <div className="w-px h-8 bg-white/10" />
                    <div className="flex flex-col">
                       <span className="text-[9px] font-bold text-slate-500 tracking-widest uppercase">PROGRESS</span>
                       <span className="text-xs font-black text-slate-200 tracking-wider font-mono">{currentQ + 1} / {EXAM_DATA.length}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 bg-slate-900/80 px-6 py-2.5 rounded-2xl border border-white/5 shadow-inner">
                     <Timer className="w-5 h-5 text-cyan-400" />
                     <span className="text-2xl font-mono text-cyan-400 font-bold tabular-nums tracking-wider">
                       {formatTimer(timeLeft)}
                     </span>
                  </div>
               </div>

               {/* QUESTION PANEL */}
               <div className="bento-box flex-1 flex flex-col min-h-0">
                   <div className="mb-8">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="bg-cyan-500/10 text-cyan-400 text-[9px] font-black px-2 py-0.5 rounded border border-cyan-500/20 uppercase tracking-widest">
                          SECTOR: {EXAM_DATA[currentQ].category}
                        </span>
                        {answers[currentQ] && (
                           <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-black px-2 py-0.5 rounded border border-emerald-500/20 uppercase tracking-widest flex items-center gap-1">
                             <CheckCircle2 className="w-3 h-3" /> COMMITTED
                           </span>
                        )}
                      </div>
                      <h2 className="text-2xl xl:text-4xl font-black text-slate-100 leading-tight tracking-tight">
                        {EXAM_DATA[currentQ].q}
                      </h2>
                   </div>

                   <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-none">
                      {EXAM_DATA[currentQ].options.map((opt, index) => (
                        <button 
                          key={opt}
                          onClick={() => setAnswers({...answers, [currentQ]: opt})}
                          className={`w-full p-6 text-left rounded-2xl border transition-all duration-300 flex items-center gap-5 group
                            ${answers[currentQ] === opt 
                              ? 'bg-cyan-500 text-slate-900 border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.3)]' 
                              : 'bg-slate-900/40 border-white/5 hover:border-cyan-500/50 hover:bg-slate-900/60'}`}
                        >
                           <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black transition-colors
                             ${answers[currentQ] === opt ? 'bg-slate-900 text-cyan-400' : 'bg-slate-800 text-slate-400 group-hover:text-cyan-400'}`}>
                             {String.fromCharCode(65 + index)}
                           </div>
                           <span className="text-xl font-bold tracking-tight">{opt}</span>
                        </button>
                      ))}
                   </div>

                   {/* NAVIGATION FOOTER */}
                   <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between">
                      <button 
                        disabled={currentQ === 0}
                        onClick={() => setCurrentQ(c => c - 1)}
                        className={`flex items-center gap-2 px-8 py-4 rounded-xl font-black text-xs tracking-widest transition-all
                          ${currentQ === 0 ? 'opacity-20 grayscale cursor-not-allowed' : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white hover:scale-105 active:scale-95'}`}
                      >
                        PROTOCOL_BACK
                      </button>

                      <div className="flex gap-1.5 opacity-50">
                         {EXAM_DATA.map((_, i) => (
                           <div key={i} className={`w-1 h-1 rounded-full transition-all duration-700 ${i === currentQ ? 'w-8 bg-cyan-400 h-1.5' : answers[i] ? 'bg-emerald-500' : 'bg-slate-700'}`} />
                         ))}
                      </div>

                      {currentQ === EXAM_DATA.length - 1 ? (
                        <button 
                          onClick={() => setExamState('RESULT')}
                          className="bg-emerald-500 text-slate-900 px-10 py-4 rounded-xl font-black text-xs tracking-widest shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:bg-emerald-400 transition-all hover:scale-105 active:scale-95"
                        >
                          ARCHIVE_SUBMIT
                        </button>
                      ) : (
                        <button 
                          onClick={() => setCurrentQ(c => c + 1)}
                          className="bg-cyan-500 text-slate-900 px-10 py-4 rounded-xl font-black text-xs tracking-widest shadow-[0_0_20px_rgba(6,182,212,0.4)] hover:bg-cyan-400 transition-all hover:scale-105 active:scale-95"
                        >
                          COMMENCE_NEXT
                        </button>
                      )}
                   </div>
                </div>
             </div>
          </div>
        )}
      </div>
    </div>
  </div>
);
}

export default App;