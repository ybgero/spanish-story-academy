import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, email, message } = body;

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Missing required fields: name, email, message" },
        { status: 400 }
      );
    }

    // --- EMAIL DISPATCH SIMULATION ---
    console.log(`[Gmail API] Received student inquiry:`);
    console.log(`- From: ${name} (${email})`);
    console.log(`- Message: "${message}"`);

    // Simulate auto-reply message
    console.log(`[Gmail API] Dispatched auto-response auto-reply email to: ${email}`);
    
    // Simulate logging inquiry to Firestore admin collections
    console.log(`[Firestore] Saved inquiry record for ${name} to '/inquiries'`);

    return NextResponse.json({
      success: true,
      messageId: `msg_${Date.now()}`,
      status: "delivered",
      info: "Auto-reply sent. Teacher alerted."
    });
  } catch (error) {
    console.error("API Contact Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error in Contact handler." },
      { status: 500 }
    );
  }
}
