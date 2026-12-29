export const SUGGESTED_PROMPT_CATEGORIES = [
  {
    id: "students",
    label: "Student Intelligence",
    icon: "GraduationCap",
    description: "Enrollment, class distribution and student profiles.",
    prompts: [
      {
        title: "Active Enrollment",
        prompt: "How many active students are enrolled?",
      },
      {
        title: "Class Distribution",
        prompt: "Show class-wise student distribution.",
      },
      {
        title: "Find a Student",
        prompt: "Find a student by ID.",
      },
      {
        title: "Recent Admissions",
        prompt: "Show recent admissions.",
      },
    ],
  },
  {
    id: "attendance",
    label: "Attendance Intelligence",
    icon: "CalendarCheck",
    description: "Daily overview, trends and low-attendance students.",
    prompts: [
      {
        title: "Today's Attendance",
        prompt: "Show today's attendance overview.",
      },
      {
        title: "Low Attendance",
        prompt: "Which students have low attendance?",
      },
      {
        title: "Attendance Trends",
        prompt: "Show monthly attendance trends.",
      },
      {
        title: "Compare Classes",
        prompt: "Compare attendance across classes.",
      },
    ],
  },
  {
    id: "payments",
    label: "Payment Intelligence",
    icon: "Wallet",
    description: "Fee collection, dues and verified payment activity.",
    prompts: [
      {
        title: "Total Collected",
        prompt: "How much fee has been collected?",
      },
      {
        title: "Outstanding Dues",
        prompt: "What is the total outstanding amount?",
      },
      {
        title: "Unpaid Students",
        prompt: "Show students with unpaid fees.",
      },
      {
        title: "Monthly Collection",
        prompt: "Show this month's collection trend.",
      },
    ],
  },
  {
    id: "academics",
    label: "Academic Intelligence",
    icon: "BookOpen",
    description: "Exams, results, routines and teachers.",
    prompts: [
      {
        title: "Latest Results",
        prompt: "Show the latest exam results.",
      },
      {
        title: "Weakest Subjects",
        prompt: "Which subjects have the lowest average?",
      },
      {
        title: "Today's Routine",
        prompt: "Show today's class routines.",
      },
      {
        title: "Teacher Overview",
        prompt: "Give me an overview of teachers.",
      },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    icon: "FileText",
    description: "Generate structured, printable school reports.",
    prompts: [
      {
        title: "School Overview Report",
        prompt: "Generate a school overview report.",
      },
      {
        title: "Attendance Report",
        prompt: "Generate an attendance report for this month.",
      },
      {
        title: "Payment Report",
        prompt: "Generate a payment report.",
      },
      {
        title: "Academic Report",
        prompt: "Generate an academic performance report.",
      },
    ],
  },
  {
    id: "search",
    label: "Smart Search",
    icon: "Search",
    description: "Find students, teachers, notices and more.",
    prompts: [
      {
        title: "Find Student",
        prompt: "Find student STU-2026-001.",
      },
      {
        title: "Find Teacher",
        prompt: "Search for a teacher.",
      },
      {
        title: "Published Notices",
        prompt: "Find published notices.",
      },
      {
        title: "Find Classes & Subjects",
        prompt: "Search for classes and subjects.",
      },
    ],
  },
  {
    id: "insights",
    label: "School Insights",
    icon: "Lightbulb",
    description: "Factual observations from current school data.",
    prompts: [
      {
        title: "Important Insights",
        prompt: "Give me important school insights.",
      },
      {
        title: "Attendance Concerns",
        prompt: "Identify classes with attendance concerns.",
      },
      {
        title: "High Outstanding Dues",
        prompt: "Show students with high outstanding dues.",
      },
      {
        title: "Low Performing Subjects",
        prompt: "Which subjects have the lowest average performance?",
      },
    ],
  },
];

// Flat list used for compact chips during a conversation.
export const COMPACT_PROMPTS = [
  {
    category: "Attendance",
    prompt: "Show today's attendance overview.",
  },
  {
    category: "Payments",
    prompt: "How much fee has been collected?",
  },
  {
    category: "Students",
    prompt: "Show class-wise student distribution.",
  },
  {
    category: "Academics",
    prompt: "Show the latest exam results.",
  },
  {
    category: "Insights",
    prompt: "Give me important school insights.",
  },
  {
    category: "Reports",
    prompt: "Generate a school overview report.",
  },
];
