// Run: npm run seed  -> creates an admin, a demo family, and 12 additional users so the UI looks alive.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const mongoose = require("mongoose");
const User = require("./models/User");
const FamilyMember = require("./models/FamilyMember");
const MedicalRecord = require("./models/MedicalRecord");
const Medicine = require("./models/Medicine");
const Reminder = require("./models/Reminder");
const Appointment = require("./models/Appointment");
const EmergencyContact = require("./models/EmergencyContact");
const Notification = require("./models/Notification");
const { generateReminders } = require("./services/reminders");
const { removeUserData } = require("./services/cascade");

const day = (offset, h = 0, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(h, m, 0, 0);
  return d;
};

function samplePdf(title) {
  const body = `BT /F1 16 Tf 30 100 Td (${title}) Tj ET`;
  return `%PDF-1.1
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 360 180]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length ${body.length}>>stream
${body}
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`;
}

async function seedAccountData(user, config, uploadsDir) {
  const createdMembers = await FamilyMember.create(
    config.members.map((m) => ({
      user: user._id,
      ...m,
    })),
  );

  const memberByKey = {};
  config.members.forEach((m, idx) => {
    memberByKey[m.key] = createdMembers[idx];
  });

  const today = day(0);
  const medsToCreate = (config.medicines || []).map((med) => ({
    user: user._id,
    member: memberByKey[med.memberKey]._id,
    medicineName: med.medicineName,
    dosage: med.dosage,
    frequency: med.frequency,
    times: med.times,
    startDate: day(med.startOffset ?? 0),
    endDate: day(med.endOffset ?? 14),
    instructions: med.instructions,
  }));

  const meds = medsToCreate.length ? await Medicine.create(medsToCreate) : [];
  for (const m of meds) {
    await generateReminders(m);
  }

  // Today's doses that are already past (generateReminders only creates future ones)
  const nowDate = new Date();
  const earlierToday = [];
  meds.forEach((med, mi) => {
    med.times.forEach((t, ti) => {
      const [h, mn] = t.split(":").map(Number);
      const at = day(0, h, mn);
      if (at < nowDate) {
        earlierToday.push({
          user: user._id,
          member: med.member,
          medicine: med._id,
          reminderTime: at,
          status: (mi + ti) % 3 === 2 ? "missed" : "taken",
          notified: true,
        });
      }
    });
  });
  if (earlierToday.length) {
    await Reminder.insertMany(earlierToday);
  }

  // Past adherence history so adherence scores have realistic data
  if (meds.length) {
    const historyDocs = [];
    [-1, -2, -3, -4, -5].forEach((d, i) => {
      meds.slice(0, 2).forEach((med, mi) => {
        const timeStr = med.times[0] || "08:30";
        const [h, min] = timeStr.split(":").map(Number);
        historyDocs.push({
          user: user._id,
          member: med.member,
          medicine: med._id,
          reminderTime: day(d, h, min),
          status: (i + mi + Math.abs(d)) % 4 === 0 ? "missed" : "taken",
          notified: true,
        });
      });
    });
    if (historyDocs.length) {
      await Reminder.insertMany(historyDocs);
    }
  }

  if (config.appointments?.length) {
    await Appointment.create(
      config.appointments.map((apt) => ({
        user: user._id,
        member: memberByKey[apt.memberKey]._id,
        doctorName: apt.doctorName,
        hospitalName: apt.hospitalName,
        appointmentDate: day(apt.dayOffset, apt.hour ?? 10, apt.minute ?? 0),
        purpose: apt.purpose,
        ...(apt.status ? { status: apt.status } : {}),
      })),
    );
  }

  if (config.emergencyContacts?.length) {
    await EmergencyContact.create(
      config.emergencyContacts.map((ec) => ({
        user: user._id,
        name: ec.name,
        phoneNumber: ec.phoneNumber,
        relation: ec.relation,
      })),
    );
  }

  if (config.records?.length) {
    for (const rec of config.records) {
      const targetMember = memberByKey[rec.memberKey];
      const stored = crypto.randomBytes(16).toString("hex") + ".pdf";
      const content = samplePdf(
        rec.fileName.replace(/\.pdf$/i, "").replace(/_/g, " "),
      );
      fs.writeFileSync(path.join(uploadsDir, stored), content);
      await MedicalRecord.create({
        user: user._id,
        member: targetMember._id,
        category: rec.category,
        fileName: rec.fileName,
        filePath: stored,
        fileType: "application/pdf",
        fileSize: content.length,
        description: rec.description,
        uploadDate: day(rec.dayOffset ?? -7, 12),
      });
    }
  }

  const defaultNotifications = [
    {
      user: user._id,
      title: "Welcome to MediVault",
      message:
        "Add your family, upload reports and schedule medicines. We will remind you on time.",
      type: "system",
    },
  ];
  const extraNotifications = (config.notifications || []).map((n) => ({
    user: user._id,
    title: n.title,
    message: n.message,
    type: n.type || "system",
    ...(n.link ? { link: n.link } : {}),
  }));
  await Notification.create([...defaultNotifications, ...extraNotifications]);
}

const DEMO_CONFIG = {
  email: "demo@medivault.com",
  password: "Demo@123",
  name: "Mahi Srivastava",
  members: [
    {
      key: "mahi",
      name: "Mahi Srivastava",
      age: 27,
      gender: "Female",
      bloodGroup: "B+",
      relation: "Self",
    },
    {
      key: "arun",
      name: "Arun Kumar Sinha",
      age: 58,
      gender: "Male",
      bloodGroup: "O+",
      relation: "Father",
    },
    {
      key: "leena",
      name: "Leena Sinha",
      age: 53,
      gender: "Female",
      bloodGroup: "A+",
      relation: "Mother",
    },
    {
      key: "shivam",
      name: "Shivam Srivastava",
      age: 24,
      gender: "Male",
      bloodGroup: "B+",
      relation: "Brother",
    },
  ],
  medicines: [
    {
      memberKey: "arun",
      medicineName: "Telmisartan",
      dosage: "40 mg",
      frequency: "Once daily",
      times: ["08:30"],
      startOffset: -12,
      endOffset: 30,
      instructions: "Morning after breakfast",
    },
    {
      memberKey: "arun",
      medicineName: "Atorvastatin",
      dosage: "10 mg",
      frequency: "Once daily",
      times: ["21:30"],
      startOffset: -12,
      endOffset: 30,
      instructions: "At night after dinner",
    },
    {
      memberKey: "leena",
      medicineName: "Levothyroxine",
      dosage: "50 mcg",
      frequency: "Once daily",
      times: ["07:00"],
      startOffset: -15,
      endOffset: 30,
      instructions: "Empty stomach with plain water",
    },
    {
      memberKey: "shivam",
      medicineName: "Azithromycin",
      dosage: "500 mg",
      frequency: "Once daily",
      times: ["14:00"],
      startOffset: -1,
      endOffset: 4,
      instructions: "After lunch",
    },
    {
      memberKey: "mahi",
      medicineName: "Vitamin B12 + Folate",
      dosage: "1 tablet",
      frequency: "Once daily",
      times: ["09:30"],
      startOffset: 0,
      endOffset: 20,
      instructions: "After breakfast",
    },
  ],
  appointments: [
    {
      memberKey: "arun",
      doctorName: "Dr. Rajeshwar Prasad",
      hospitalName: "IGIMS, Patna",
      dayOffset: 3,
      hour: 11,
      minute: 0,
      purpose: "Blood pressure and lipid profile check-up",
    },
    {
      memberKey: "leena",
      doctorName: "Dr. Kavita Choudhary",
      hospitalName: "Paras HMRI, Patna",
      dayOffset: 7,
      hour: 16,
      minute: 30,
      purpose: "Thyroid function review",
    },
    {
      memberKey: "shivam",
      doctorName: "Dr. Sandeep Mishra",
      hospitalName: "Ruban Memorial Hospital",
      dayOffset: -4,
      hour: 12,
      minute: 0,
      purpose: "Throat infection and fever consultation",
      status: "Completed",
    },
  ],
  emergencyContacts: [
    {
      name: "Dr. Rajeshwar Prasad",
      phoneNumber: "+91 94310 22819",
      relation: "Family physician",
    },
    {
      name: "Shivam Srivastava",
      phoneNumber: "+91 98350 67412",
      relation: "Brother",
    },
  ],
  records: [
    {
      memberKey: "arun",
      category: "Lab report",
      fileName: "Lipid_Profile_Arun.pdf",
      description: "Total cholesterol, HDL, LDL and triglycerides report",
      dayOffset: -14,
    },
    {
      memberKey: "leena",
      category: "Lab report",
      fileName: "Thyroid_Panel_Leena.pdf",
      description: "TSH, Free T3 and Free T4 report",
      dayOffset: -10,
    },
    {
      memberKey: "shivam",
      category: "Prescription",
      fileName: "Prescription_Shivam_Nov.pdf",
      description: "Antibiotic course and hydration advice",
      dayOffset: -4,
    },
    {
      memberKey: "mahi",
      category: "Vaccination",
      fileName: "Vaccination_Record_Mahi.pdf",
      description: "Routine adult immunization log",
      dayOffset: -60,
    },
  ],
  notifications: [
    {
      title: "Appointment with Dr. Rajeshwar Prasad",
      message: "Arun Kumar Sinha · IGIMS, Patna · in 3 days",
      type: "appointment",
      link: "/app/appointments",
    },
  ],
};

const EXTRA_USERS = [
  {
    name: "Ananya Verma",
    email: "ananya.verma@medivault.com",
    password: "User@123",
    members: [
      {
        key: "self",
        name: "Ananya Verma",
        age: 29,
        gender: "Female",
        bloodGroup: "O+",
        relation: "Self",
      },
      {
        key: "mother",
        name: "Meena Verma",
        age: 55,
        gender: "Female",
        bloodGroup: "O+",
        relation: "Mother",
      },
    ],
    medicines: [
      {
        memberKey: "mother",
        medicineName: "Amlodipine",
        dosage: "5 mg",
        frequency: "Once daily",
        times: ["08:00"],
        startOffset: -7,
        endOffset: 25,
        instructions: "Morning",
      },
    ],
    appointments: [
      {
        memberKey: "mother",
        doctorName: "Dr. Alok Pandey",
        hospitalName: "Medanta, Lucknow",
        dayOffset: 4,
        hour: 10,
        minute: 30,
        purpose: "Routine BP review",
      },
    ],
    emergencyContacts: [
      {
        name: "Meena Verma",
        phoneNumber: "+91 98111 45201",
        relation: "Mother",
      },
    ],
    records: [
      {
        memberKey: "self",
        category: "Lab report",
        fileName: "CBC_Report_Ananya.pdf",
        description: "Complete blood count panel",
        dayOffset: -12,
      },
    ],
  },
  {
    name: "Siddharth Kulkarni",
    email: "siddharth.kulkarni@medivault.com",
    password: "User@123",
    members: [
      {
        key: "self",
        name: "Siddharth Kulkarni",
        age: 34,
        gender: "Male",
        bloodGroup: "A+",
        relation: "Self",
      },
      {
        key: "spouse",
        name: "Priya Kulkarni",
        age: 31,
        gender: "Female",
        bloodGroup: "B+",
        relation: "Wife",
      },
      {
        key: "son",
        name: "Vivaan Kulkarni",
        age: 5,
        gender: "Male",
        bloodGroup: "A+",
        relation: "Son",
      },
    ],
    medicines: [
      {
        memberKey: "son",
        medicineName: "Montelukast + Levocetirizine",
        dosage: "2.5 ml",
        frequency: "Once daily",
        times: ["20:30"],
        startOffset: -2,
        endOffset: 7,
        instructions: "Before sleep",
      },
    ],
    appointments: [
      {
        memberKey: "son",
        doctorName: "Dr. Swati Deshmukh",
        hospitalName: "Sahyadri Hospital, Pune",
        dayOffset: 5,
        hour: 17,
        minute: 0,
        purpose: "Pediatric allergy follow-up",
      },
    ],
    emergencyContacts: [
      {
        name: "Priya Kulkarni",
        phoneNumber: "+91 98220 71834",
        relation: "Wife",
      },
    ],
    records: [
      {
        memberKey: "son",
        category: "Vaccination",
        fileName: "Pediatric_Vaccines_Vivaan.pdf",
        description: "Childhood immunization chart",
        dayOffset: -45,
      },
    ],
  },
  {
    name: "Harpreet Kaur Gill",
    email: "harpreet.gill@medivault.com",
    password: "User@123",
    members: [
      {
        key: "self",
        name: "Harpreet Kaur Gill",
        age: 41,
        gender: "Female",
        bloodGroup: "AB+",
        relation: "Self",
      },
      {
        key: "father",
        name: "Gurpreet Singh Gill",
        age: 69,
        gender: "Male",
        bloodGroup: "O-",
        relation: "Father",
      },
    ],
    medicines: [
      {
        memberKey: "father",
        medicineName: "Glimepiride",
        dosage: "2 mg",
        frequency: "Once daily",
        times: ["07:45"],
        startOffset: -10,
        endOffset: 25,
        instructions: "30 mins before breakfast",
      },
    ],
    appointments: [
      {
        memberKey: "father",
        doctorName: "Dr. Jasbir Sandhu",
        hospitalName: "Fortis Hospital, Mohali",
        dayOffset: 2,
        hour: 9,
        minute: 30,
        purpose: "Fasting blood sugar review",
      },
    ],
    emergencyContacts: [
      {
        name: "Gurpreet Singh Gill",
        phoneNumber: "+91 98140 55921",
        relation: "Father",
      },
    ],
    records: [
      {
        memberKey: "father",
        category: "Lab report",
        fileName: "HbA1c_Gurpreet.pdf",
        description: "Quarterly glycemic control test",
        dayOffset: -8,
      },
    ],
  },
  {
    name: "Karthik Subramanian",
    email: "karthik.subramanian@medivault.com",
    password: "User@123",
    members: [
      {
        key: "self",
        name: "Karthik Subramanian",
        age: 31,
        gender: "Male",
        bloodGroup: "O+",
        relation: "Self",
      },
      {
        key: "mother",
        name: "Lakshmi Subramanian",
        age: 60,
        gender: "Female",
        bloodGroup: "B+",
        relation: "Mother",
      },
    ],
    medicines: [
      {
        memberKey: "mother",
        medicineName: "Calcium + Vitamin D3",
        dosage: "500 mg",
        frequency: "Twice daily",
        times: ["09:00", "21:00"],
        startOffset: -6,
        endOffset: 24,
        instructions: "After meals",
      },
    ],
    appointments: [
      {
        memberKey: "mother",
        doctorName: "Dr. Venkat Raman",
        hospitalName: "Apollo Hospitals, Chennai",
        dayOffset: 6,
        hour: 11,
        minute: 15,
        purpose: "Bone density and joint consultation",
      },
    ],
    emergencyContacts: [
      {
        name: "Dr. Venkat Raman",
        phoneNumber: "+91 98401 33910",
        relation: "Orthopedic specialist",
      },
    ],
    records: [
      {
        memberKey: "mother",
        category: "Prescription",
        fileName: "Ortho_Prescription_Lakshmi.pdf",
        description: "Joint care and supplement plan",
        dayOffset: -11,
      },
    ],
  },
  {
    name: "Neha Agarwal",
    email: "neha.agarwal@medivault.com",
    password: "User@123",
    members: [
      {
        key: "self",
        name: "Neha Agarwal",
        age: 26,
        gender: "Female",
        bloodGroup: "A-",
        relation: "Self",
      },
      {
        key: "brother",
        name: "Raghav Agarwal",
        age: 22,
        gender: "Male",
        bloodGroup: "O+",
        relation: "Brother",
      },
    ],
    medicines: [
      {
        memberKey: "self",
        medicineName: "Iron + Folic Acid",
        dosage: "100 mg",
        frequency: "Once daily",
        times: ["13:00"],
        startOffset: -4,
        endOffset: 26,
        instructions: "After lunch with citrus",
      },
    ],
    appointments: [
      {
        memberKey: "self",
        doctorName: "Dr. Richa Malhotra",
        hospitalName: "Max Super Speciality, Saket",
        dayOffset: 8,
        hour: 15,
        minute: 0,
        purpose: "Hemoglobin follow-up",
      },
    ],
    emergencyContacts: [
      {
        name: "Raghav Agarwal",
        phoneNumber: "+91 98182 60492",
        relation: "Brother",
      },
    ],
    records: [
      {
        memberKey: "self",
        category: "Lab report",
        fileName: "Iron_Studies_Neha.pdf",
        description: "Serum ferritin and hemoglobin report",
        dayOffset: -6,
      },
    ],
  },
  {
    name: "Farhan Siddiqui",
    email: "farhan.siddiqui@medivault.com",
    password: "User@123",
    members: [
      {
        key: "self",
        name: "Farhan Siddiqui",
        age: 36,
        gender: "Male",
        bloodGroup: "B+",
        relation: "Self",
      },
      {
        key: "father",
        name: "Tariq Siddiqui",
        age: 64,
        gender: "Male",
        bloodGroup: "A+",
        relation: "Father",
      },
    ],
    medicines: [
      {
        memberKey: "father",
        medicineName: "Pantoprazole",
        dosage: "40 mg",
        frequency: "Once daily",
        times: ["07:30"],
        startOffset: -5,
        endOffset: 15,
        instructions: "Before breakfast",
      },
    ],
    appointments: [
      {
        memberKey: "father",
        doctorName: "Dr. Zoya Khan",
        hospitalName: "KGMU, Lucknow",
        dayOffset: 3,
        hour: 10,
        minute: 0,
        purpose: "Gastroenterology check-up",
      },
    ],
    emergencyContacts: [
      {
        name: "Farhan Siddiqui",
        phoneNumber: "+91 99351 88210",
        relation: "Self",
      },
    ],
    records: [
      {
        memberKey: "father",
        category: "Prescription",
        fileName: "GI_Prescription_Tariq.pdf",
        description: "Acid reflux management plan",
        dayOffset: -5,
      },
    ],
  },
  {
    name: "Divya Nair",
    email: "divya.nair@medivault.com",
    password: "User@123",
    members: [
      {
        key: "self",
        name: "Divya Nair",
        age: 30,
        gender: "Female",
        bloodGroup: "O+",
        relation: "Self",
      },
      {
        key: "mother",
        name: "Geetha Nair",
        age: 57,
        gender: "Female",
        bloodGroup: "AB+",
        relation: "Mother",
      },
    ],
    medicines: [
      {
        memberKey: "mother",
        medicineName: "Rosuvastatin",
        dosage: "10 mg",
        frequency: "Once daily",
        times: ["21:00"],
        startOffset: -9,
        endOffset: 21,
        instructions: "Night dose",
      },
    ],
    appointments: [
      {
        memberKey: "mother",
        doctorName: "Dr. Harish Menon",
        hospitalName: "Amrita Hospital, Kochi",
        dayOffset: 9,
        hour: 11,
        minute: 30,
        purpose: "Annual preventive cardiology check",
      },
    ],
    emergencyContacts: [
      {
        name: "Geetha Nair",
        phoneNumber: "+91 94470 19283",
        relation: "Mother",
      },
    ],
    records: [
      {
        memberKey: "mother",
        category: "Lab report",
        fileName: "ECG_And_Lipids_Geetha.pdf",
        description: "Routine cardiac screening report",
        dayOffset: -15,
      },
    ],
  },
  {
    name: "Rohan Deshpande",
    email: "rohan.deshpande@medivault.com",
    password: "User@123",
    members: [
      {
        key: "self",
        name: "Rohan Deshpande",
        age: 39,
        gender: "Male",
        bloodGroup: "A-",
        relation: "Self",
      },
      {
        key: "spouse",
        name: "Pallavi Deshpande",
        age: 36,
        gender: "Female",
        bloodGroup: "O+",
        relation: "Wife",
      },
    ],
    medicines: [
      {
        memberKey: "self",
        medicineName: "Losartan",
        dosage: "50 mg",
        frequency: "Once daily",
        times: ["08:15"],
        startOffset: -8,
        endOffset: 22,
        instructions: "Morning with water",
      },
    ],
    appointments: [
      {
        memberKey: "self",
        doctorName: "Dr. Mandar Joshi",
        hospitalName: "Deenanath Mangeshkar Hospital",
        dayOffset: 4,
        hour: 18,
        minute: 0,
        purpose: "Hypertension follow-up",
      },
    ],
    emergencyContacts: [
      {
        name: "Pallavi Deshpande",
        phoneNumber: "+91 98231 44509",
        relation: "Wife",
      },
    ],
    records: [
      {
        memberKey: "self",
        category: "Lab report",
        fileName: "Kidney_Function_Rohan.pdf",
        description: "Creatinine and electrolytes panel",
        dayOffset: -9,
      },
    ],
  },
  {
    name: "Sneha Chatterjee",
    email: "sneha.chatterjee@medivault.com",
    password: "User@123",
    members: [
      {
        key: "self",
        name: "Sneha Chatterjee",
        age: 28,
        gender: "Female",
        bloodGroup: "B-",
        relation: "Self",
      },
      {
        key: "father",
        name: "Subrata Chatterjee",
        age: 62,
        gender: "Male",
        bloodGroup: "B+",
        relation: "Father",
      },
    ],
    medicines: [
      {
        memberKey: "father",
        medicineName: "Metformin SR",
        dosage: "500 mg",
        frequency: "Twice daily",
        times: ["08:00", "20:00"],
        startOffset: -11,
        endOffset: 19,
        instructions: "After meals",
      },
    ],
    appointments: [
      {
        memberKey: "father",
        doctorName: "Dr. Debashish Sen",
        hospitalName: "AMRI Hospitals, Kolkata",
        dayOffset: 5,
        hour: 10,
        minute: 45,
        purpose: "Endocrinology consultation",
      },
    ],
    emergencyContacts: [
      {
        name: "Subrata Chatterjee",
        phoneNumber: "+91 98300 77412",
        relation: "Father",
      },
    ],
    records: [
      {
        memberKey: "father",
        category: "Prescription",
        fileName: "Diabetic_Care_Subrata.pdf",
        description: "Diet and medication schedule",
        dayOffset: -11,
      },
    ],
  },
  {
    name: "Aditya Rathore",
    email: "aditya.rathore@medivault.com",
    password: "User@123",
    members: [
      {
        key: "self",
        name: "Aditya Rathore",
        age: 32,
        gender: "Male",
        bloodGroup: "O+",
        relation: "Self",
      },
      {
        key: "mother",
        name: "Pushpa Rathore",
        age: 59,
        gender: "Female",
        bloodGroup: "A+",
        relation: "Mother",
      },
    ],
    medicines: [
      {
        memberKey: "mother",
        medicineName: "Amlodipine + Atenolol",
        dosage: "5/50 mg",
        frequency: "Once daily",
        times: ["08:30"],
        startOffset: -6,
        endOffset: 24,
        instructions: "Morning after breakfast",
      },
    ],
    appointments: [
      {
        memberKey: "mother",
        doctorName: "Dr. Virendra Singh",
        hospitalName: "SMS Hospital, Jaipur",
        dayOffset: 2,
        hour: 12,
        minute: 0,
        purpose: "Blood pressure monitoring",
      },
    ],
    emergencyContacts: [
      {
        name: "Aditya Rathore",
        phoneNumber: "+91 98290 51238",
        relation: "Self",
      },
    ],
    records: [
      {
        memberKey: "mother",
        category: "Lab report",
        fileName: "Metabolic_Panel_Pushpa.pdf",
        description: "Routine biochemistry results",
        dayOffset: -7,
      },
    ],
  },
  {
    name: "Meghna Reddy",
    email: "meghna.reddy@medivault.com",
    password: "User@123",
    members: [
      {
        key: "self",
        name: "Meghna Reddy",
        age: 25,
        gender: "Female",
        bloodGroup: "AB+",
        relation: "Self",
      },
      {
        key: "brother",
        name: "Vikram Reddy",
        age: 29,
        gender: "Male",
        bloodGroup: "O+",
        relation: "Brother",
      },
    ],
    medicines: [
      {
        memberKey: "brother",
        medicineName: "Cetirizine",
        dosage: "10 mg",
        frequency: "Once daily",
        times: ["21:30"],
        startOffset: -3,
        endOffset: 7,
        instructions: "At night",
      },
    ],
    appointments: [
      {
        memberKey: "brother",
        doctorName: "Dr. Srinivas Rao",
        hospitalName: "Yashoda Hospitals, Hyderabad",
        dayOffset: 6,
        hour: 16,
        minute: 0,
        purpose: "ENT and sinus review",
      },
    ],
    emergencyContacts: [
      {
        name: "Vikram Reddy",
        phoneNumber: "+91 98490 66317",
        relation: "Brother",
      },
    ],
    records: [
      {
        memberKey: "brother",
        category: "Prescription",
        fileName: "ENT_Prescription_Vikram.pdf",
        description: "Allergy relief course",
        dayOffset: -3,
      },
    ],
  },
  {
    name: "Pranav Joshi",
    email: "pranav.joshi@medivault.com",
    password: "User@123",
    members: [
      {
        key: "self",
        name: "Pranav Joshi",
        age: 37,
        gender: "Male",
        bloodGroup: "B+",
        relation: "Self",
      },
      {
        key: "father",
        name: "Mahesh Joshi",
        age: 66,
        gender: "Male",
        bloodGroup: "O-",
        relation: "Father",
      },
    ],
    medicines: [
      {
        memberKey: "father",
        medicineName: "Clopidogrel",
        dosage: "75 mg",
        frequency: "Once daily",
        times: ["13:30"],
        startOffset: -10,
        endOffset: 20,
        instructions: "After lunch",
      },
    ],
    appointments: [
      {
        memberKey: "father",
        doctorName: "Dr. Nikhil Kulkarni",
        hospitalName: "Jupiter Hospital, Thane",
        dayOffset: 7,
        hour: 10,
        minute: 30,
        purpose: "Cardiology follow-up visit",
      },
    ],
    emergencyContacts: [
      {
        name: "Dr. Nikhil Kulkarni",
        phoneNumber: "+91 98201 90456",
        relation: "Cardiologist",
      },
    ],
    records: [
      {
        memberKey: "father",
        category: "Lab report",
        fileName: "Echo_And_Bloods_Mahesh.pdf",
        description: "Recent clinical investigation summary",
        dayOffset: -12,
      },
    ],
  },
];

(async () => {
  await mongoose.connect(
    process.env.MONGO_URI || "mongodb://127.0.0.1:27017/medivault",
  );

  const emailsToReset = [
    "admin@medivault.com",
    DEMO_CONFIG.email,
    ...EXTRA_USERS.map((u) => u.email),
  ];

  for (const email of emailsToReset) {
    const old = await User.findOne({ email });
    if (old) await removeUserData(old._id);
  }

  await User.create({
    name: "MediVault Admin",
    email: "admin@medivault.com",
    password: "Admin@123",
    role: "admin",
  });

  const demoUser = await User.create({
    name: DEMO_CONFIG.name,
    email: DEMO_CONFIG.email,
    password: DEMO_CONFIG.password,
  });

  const uploads = path.join(__dirname, "uploads");
  fs.mkdirSync(uploads, { recursive: true });

  await seedAccountData(demoUser, DEMO_CONFIG, uploads);

  for (const cfg of EXTRA_USERS) {
    const extraUser = await User.create({
      name: cfg.name,
      email: cfg.email,
      password: cfg.password,
    });
    await seedAccountData(extraUser, cfg, uploads);
  }

  console.log("\nSeed complete");
  console.log("  Admin : admin@medivault.com / Admin@123");
  console.log(
    `  Demo  : ${DEMO_CONFIG.email} / ${DEMO_CONFIG.password} (${DEMO_CONFIG.name})`,
  );
  console.log(
    `  Extra : ${EXTRA_USERS.length} additional users seeded (password: User@123)\n`,
  );
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
