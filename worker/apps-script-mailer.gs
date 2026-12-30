/**
 * Google Apps Script Mail Relay for wedding-guestbook-api
 * 1. Go to https://script.google.com/ -> New project -> Paste this file.
 * 2. Project Settings -> Script Properties -> Add:
 *    - MAIL_RELAY_SECRET: a random string (>= 16 chars)
 *    - NOTIFY_EMAIL: your Gmail address (e.g. you@gmail.com)
 * 3. Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Copy the Web app URL and add TWO Secrets to Cloudflare Worker `wedding-guestbook-api`:
 *    - GAS_MAIL_URL
 *    - MAIL_RELAY_SECRET (exact same string as step 2)
 */
function doPost(e) {
  try {
    var props = PropertiesService.getScriptProperties();
    var expectedSecret = props.getProperty('MAIL_RELAY_SECRET') || '';
    var notifyEmail = props.getProperty('NOTIFY_EMAIL') || '';

    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!expectedSecret || expectedSecret.length < 16 || body.secret !== expectedSecret) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'Unauthorized' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var to = notifyEmail || Session.getEffectiveUser().getEmail();
    var subject = String(body.subject || 'Lời chúc mới').slice(0, 140);
    var htmlBody = String(body.html || '');

    MailApp.sendEmail({
      to: to,
      subject: subject,
      htmlBody: htmlBody,
    });

    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
