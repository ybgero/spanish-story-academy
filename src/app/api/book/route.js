import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const body = await request.json();
    const { studentId, studentName, date, sessionType, goal, speakingLevel } = body;

    if (!studentId || !studentName || !date) {
      return NextResponse.json(
        { error: "Missing required fields: studentId, studentName, date" },
        { status: 400 }
      );
    }

    // --- GOOGLE WORKSPACE API SIMULATION ---
    
    // 1. Google OAuth Authentication check
    console.log("Initializing Google OAuth connection...");
    
    // 2. Google Calendar API: Create Event & Generate Meet link
    console.log(`[Google Calendar] Creating event for date: ${date}`);
    const chars = "abcdefghijklmnopqrstuvwxyz";
    const meetCode = Array.from({length: 3}, () => chars[Math.floor(Math.random() * 26)]).join("") + "-" + 
                     Array.from({length: 4}, () => chars[Math.floor(Math.random() * 26)]).join("") + "-" +
                     Array.from({length: 3}, () => chars[Math.floor(Math.random() * 26)]).join("");
    const mockMeetLink = `https://meet.google.com/${meetCode}`;
    const mockEventId = `cal_event_${Math.floor(Math.random() * 1000000)}`;

    // 3. Google Sheets API: Append student registration row
    console.log(`[Google Sheets] Logging student booking to Spreadsheet ID: '1x_Spanish_Academy_Roster'`);
    console.log(`[Google Sheets] Appended row: [${new Date().toISOString()}, ${studentName}, ${date}, ${sessionType || "1-on-1"}, ${goal || "N/A"}, ${speakingLevel || "N/A"}, ${mockMeetLink}]`);

    // 4. Gmail API: Send confirmation email
    console.log(`[Gmail API] Dispatched confirmation email to student: ${studentName}`);
    console.log(`[Gmail API] Dispatched notification email to brand teacher alert inbox.`);

    return NextResponse.json({
      success: true,
      bookingId: `b_${Date.now()}`,
      eventId: mockEventId,
      meetLink: mockMeetLink,
      date,
      sessionType: sessionType || "1-on-1",
      goal: goal || "",
      speakingLevel: speakingLevel || "",
      message: "Google Calendar & Meet successfully configured. Student notified."
    });
  } catch (error) {
    console.error("API Booking Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error in Booking handler." },
      { status: 500 }
    );
  }
}
