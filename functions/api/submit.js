export async function onRequestPost(context) {
  try {
    const formData = await context.request.formData();

    // Basic honeypot check (if bots fill out this hidden field, silently return success)
    if (formData.get('website_url')) {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const name = (formData.get('full_name') || '').toString().trim();
    const email = (formData.get('email') || '').toString().trim();
    const phone = (formData.get('phone') || '').toString().trim();
    const org = (formData.get('organization') || '').toString().trim();
    const service = (formData.get('service') || '').toString().trim();
    const message = (formData.get('message') || '').toString().trim();

    if (!name || !email) {
      return new Response(JSON.stringify({ error: 'Name and email are required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const resendApiKey = context.env.RESEND_API_KEY;
    const toEmail = context.env.CONTACT_TO_EMAIL || 'info@frontlinetechnology360.com';
    const fromEmail = context.env.CONTACT_FROM_EMAIL || 'website@frontlinetechnology360.com';

    const emailBody = `
New Consultation Request from FrontlineTechnology360.com

Name:         ${name}
Organization: ${org || 'N/A'}
Email:        ${email}
Phone:        ${phone || 'N/A'}
Service Area: ${service || 'General Inquiry'}

Message:
${message || '(No message provided)'}
    `.trim();

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `Frontline Tech 360 <${fromEmail}>`,
        to: [toEmail],
        reply_to: email,
        subject: `Consultation Request: ${name} (${service || 'General'})`,
        text: emailBody,
      }),
    });

    if (!resendRes.ok) {
      const errText = await resendRes.text();
      console.error('Resend error:', errText);
      return new Response(JSON.stringify({ error: 'Failed to send email.' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Submit error:', err);
    return new Response(JSON.stringify({ error: 'Server error processing request.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}