#!/usr/bin/env node

// Simple test script to verify Supabase email function
// Run with: node test-email.js

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY environment variables');
  process.exit(1);
}

async function testEmail() {
  try {
    console.log('📧 Testing email function...');

    const response = await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: 'test@example.com', // Replace with your test email
        toName: 'Test User',
        subject: 'WCC Portal Email Test',
        body: 'This is a test email from the WCC Hostel Permission Portal.\n\nIf you received this, the email setup is working correctly!'
      })
    });

    if (response.ok) {
      console.log('✅ Email function responded successfully');
      const result = await response.json();
      console.log('Response:', result);
    } else {
      console.error('❌ Email function failed:', response.status, response.statusText);
      const error = await response.text();
      console.error('Error details:', error);
    }
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testEmail();