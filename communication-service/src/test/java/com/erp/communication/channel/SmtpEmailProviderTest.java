package com.erp.communication.channel;

import com.erp.communication.channel.email.EmailMessage;
import com.erp.communication.channel.email.SmtpEmailProvider;
import com.erp.communication.config.SmtpProperties;
import com.erp.communication.model.Attachment;
import com.erp.communication.model.CommunicationResult;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mail.MailException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessagePreparator;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Properties;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class SmtpEmailProviderTest {

    private TestJavaMailSender mailSender;
    private SmtpProperties properties;
    private SmtpEmailProvider smtpProvider;

    static class TestJavaMailSender implements JavaMailSender {
        List<MimeMessage> sentMessages = new ArrayList<>();
        MailException sendException;

        @Override
        public MimeMessage createMimeMessage() {
            return new MimeMessage(Session.getInstance(new Properties()));
        }

        @Override
        public MimeMessage createMimeMessage(InputStream contentStream) {
            return createMimeMessage();
        }

        @Override
        public void send(MimeMessage mimeMessage) throws MailException {
            if (sendException != null) {
                throw sendException;
            }
            sentMessages.add(mimeMessage);
        }

        @Override
        public void send(MimeMessage... mimeMessages) throws MailException {
            for (MimeMessage msg : mimeMessages) {
                send(msg);
            }
        }

        @Override
        public void send(MimeMessagePreparator mimeMessagePreparator) throws MailException {}

        @Override
        public void send(MimeMessagePreparator... mimeMessagePreparators) throws MailException {}

        @Override
        public void send(SimpleMailMessage simpleMessage) throws MailException {}

        @Override
        public void send(SimpleMailMessage... simpleMessages) throws MailException {}
    }

    @BeforeEach
    void setUp() {
        mailSender = new TestJavaMailSender();
        properties = new SmtpProperties();
        properties.setFromAddress("custom-sender@mark2.in");
        properties.setFromName("Nexmool Verification");
        properties.setHost("smtp.example.com");
        properties.setPort(587);

        smtpProvider = new SmtpEmailProvider(mailSender, properties);
    }

    @Test
    @DisplayName("Should send email successfully and set explicit From address")
    void testSendEmailSuccess() throws Exception {
        EmailMessage message = EmailMessage.builder()
                .notificationId(UUID.randomUUID())
                .companyId(UUID.randomUUID())
                .recipient("employee@example.com")
                .subject("Welcome to Nexmool ERP")
                .htmlBody("<p>Hello</p>")
                .textBody("Hello")
                .attachments(List.of(
                        Attachment.builder()
                                .filename("invoice.pdf")
                                .contentType("application/pdf")
                                .data("sample-pdf-bytes".getBytes(StandardCharsets.UTF_8))
                                .build()
                ))
                .build();

        CommunicationResult result = smtpProvider.sendEmail(message);

        assertTrue(result.isSuccess());
        assertEquals("SMTP", result.getProviderName());
        assertNotNull(result.getProviderMessageId());

        assertEquals(1, mailSender.sentMessages.size());
        MimeMessage sentMessage = mailSender.sentMessages.get(0);
        assertNotNull(sentMessage.getFrom());
        assertEquals("custom-sender@mark2.in", ((jakarta.mail.internet.InternetAddress) sentMessage.getFrom()[0]).getAddress());
        assertEquals("Nexmool Verification", ((jakarta.mail.internet.InternetAddress) sentMessage.getFrom()[0]).getPersonal());
    }

    @Test
    @DisplayName("Should reject blank or invalid recipient email")
    void testInvalidRecipient() {
        EmailMessage message = EmailMessage.builder()
                .notificationId(UUID.randomUUID())
                .companyId(UUID.randomUUID())
                .recipient("not-an-email")
                .subject("Test")
                .build();

        CommunicationResult result = smtpProvider.sendEmail(message);

        assertFalse(result.isSuccess());
        assertTrue(result.getErrorMessage().contains("Invalid recipient email"));
        assertEquals(0, mailSender.sentMessages.size());
    }

    @Test
    @DisplayName("Should catch SMTP socket exception without printing secrets")
    void testSmtpExceptionHandling() {
        mailSender.sendException = new MailSendException("SMTP server connection timeout: auth password=secret_pw");

        EmailMessage message = EmailMessage.builder()
                .notificationId(UUID.randomUUID())
                .companyId(UUID.randomUUID())
                .recipient("user@example.com")
                .subject("Test")
                .htmlBody("<p>Test</p>")
                .build();

        CommunicationResult result = smtpProvider.sendEmail(message);

        assertFalse(result.isSuccess());
        assertNotNull(result.getErrorMessage());
        assertFalse(result.getErrorMessage().contains("secret_pw"));
    }

    @Test
    @DisplayName("Should compose and send HTML-only email without multipart errors")
    void testHtmlOnlyEmailComposition() throws Exception {
        EmailMessage message = EmailMessage.builder()
                .notificationId(UUID.randomUUID())
                .companyId(UUID.randomUUID())
                .recipient("test@example.com")
                .subject("HTML Only Notification")
                .htmlBody("<div style='color:blue'><h1>Welcome</h1><p>Test HTML body</p></div>")
                .build();

        CommunicationResult result = smtpProvider.sendEmail(message);

        assertTrue(result.isSuccess());
        assertEquals("SMTP", result.getProviderName());

        assertEquals(1, mailSender.sentMessages.size());
        MimeMessage sentMessage = mailSender.sentMessages.get(0);
        assertEquals("test@example.com", ((jakarta.mail.internet.InternetAddress) sentMessage.getAllRecipients()[0]).getAddress());
        assertEquals("HTML Only Notification", sentMessage.getSubject());
        assertNotNull(sentMessage.getContentType());
    }

    @Test
    @DisplayName("Should compose plain-text and HTML alternative content without attachments")
    void testPlainTextAndHtmlAlternativeContentWithoutAttachments() throws Exception {
        EmailMessage message = EmailMessage.builder()
                .notificationId(UUID.randomUUID())
                .companyId(UUID.randomUUID())
                .recipient("employee@example.com")
                .subject("Alternative Text and HTML Test")
                .textBody("Hello Employee, Welcome to Nexmool ERP! Please visit https://www.mark2.in/erp to login.")
                .htmlBody("<p>Hello Employee,</p><p>Welcome to <strong>Nexmool ERP</strong>!</p><p><a href='https://www.mark2.in/erp'>Login</a></p>")
                .attachments(null)
                .build();

        CommunicationResult result = smtpProvider.sendEmail(message);

        assertTrue(result.isSuccess(), "Email with alternative plain text and HTML should succeed in multipart mode");
        assertEquals("SMTP", result.getProviderName());

        assertEquals(1, mailSender.sentMessages.size());
        MimeMessage sentMessage = mailSender.sentMessages.get(0);
        assertNotNull(sentMessage.getContent());
        assertTrue(sentMessage.getContentType().toLowerCase().contains("multipart"));
    }

    @Test
    @DisplayName("Should compose organization user invitation email correctly with branding, recipient, and activation link")
    void testOrganizationUserInvitationEmailComposition() throws Exception {
        String activationLink = "https://www.mark2.in/erp/set-password?token=user_invitation_token_123456";
        String orgName = "Apex Global Enterprise";

        EmailMessage message = EmailMessage.builder()
                .notificationId(UUID.randomUUID())
                .companyId(UUID.randomUUID())
                .recipient("newuser@apex.com")
                .subject("Welcome to " + orgName + " - Activate Your Account")
                .textBody("Welcome to " + orgName + "!\n\nPlease activate your account here: " + activationLink)
                .htmlBody("<div style='font-family:sans-serif;'><h1>Welcome to " + orgName + "</h1><p><a href='" + activationLink + "'>Activate Your Account</a></p></div>")
                .build();

        CommunicationResult result = smtpProvider.sendEmail(message);

        assertTrue(result.isSuccess());
        assertEquals(1, mailSender.sentMessages.size());
        MimeMessage sentMessage = mailSender.sentMessages.get(0);
        assertEquals("newuser@apex.com", ((jakarta.mail.internet.InternetAddress) sentMessage.getAllRecipients()[0]).getAddress());
        assertEquals("Welcome to Apex Global Enterprise - Activate Your Account", sentMessage.getSubject());
        assertEquals("custom-sender@mark2.in", ((jakarta.mail.internet.InternetAddress) sentMessage.getFrom()[0]).getAddress());
    }

    @Test
    @DisplayName("Should compose employee provisioning email correctly with branding, recipient, and setup link")
    void testEmployeeProvisioningEmailComposition() throws Exception {
        String setupUrl = "https://www.mark2.in/erp/set-password?token=mock_setup_token_xyz987";
        String loginUrl = "https://www.mark2.in/erp/c/acme-corp/login";

        EmailMessage message = EmailMessage.builder()
                .notificationId(UUID.randomUUID())
                .companyId(UUID.randomUUID())
                .recipient("newhire@acme.com")
                .subject("Your Nexmool ERP Account Is Ready — Set Your Password")
                .textBody("Hello New Hire,\n\nYour account has been provisioned in Acme Corp.\nUsername: newhire\nSet Password: " + setupUrl + "\nLogin: " + loginUrl)
                .htmlBody("<div style='font-family:sans-serif;'><h1>Welcome to Acme Corp</h1><p>Username: <strong>newhire</strong></p><a href='" + setupUrl + "'>Set Your Password</a></div>")
                .build();

        CommunicationResult result = smtpProvider.sendEmail(message);

        assertTrue(result.isSuccess());
        assertEquals(1, mailSender.sentMessages.size());
        MimeMessage sentMessage = mailSender.sentMessages.get(0);
        assertEquals("newhire@acme.com", ((jakarta.mail.internet.InternetAddress) sentMessage.getAllRecipients()[0]).getAddress());
        assertEquals("Your Nexmool ERP Account Is Ready — Set Your Password", sentMessage.getSubject());
        assertEquals("custom-sender@mark2.in", ((jakarta.mail.internet.InternetAddress) sentMessage.getFrom()[0]).getAddress());
        assertEquals("Nexmool Verification", ((jakarta.mail.internet.InternetAddress) sentMessage.getFrom()[0]).getPersonal());
    }

    @Test
    @DisplayName("Should classify composition and invalid recipient errors as permanent (non-retryable)")
    void testCompositionErrorHandlingAndSanitization() {
        EmailMessage message = EmailMessage.builder()
                .notificationId(UUID.randomUUID())
                .companyId(UUID.randomUUID())
                .recipient("invalid-format-without-at")
                .subject("Test")
                .build();

        CommunicationResult result = smtpProvider.sendEmail(message);

        assertFalse(result.isSuccess());
        assertFalse(result.isRetryable(), "Invalid recipient address must be classified as permanent failure");
        assertTrue(result.getErrorMessage().contains("Invalid recipient email address format"));
    }

    @Test
    @DisplayName("Should align From address to authenticated username and route original sender to Reply-To when using Gmail SMTP")
    void testGmailSenderMismatchAlignmentAndReplyTo() throws Exception {
        properties.setHost("smtp.gmail.com");
        properties.setUsername("authenticated-account@gmail.com");
        properties.setFromAddress("different-sender@gmail.com");
        properties.setFromName("Nexmool Alerts");
        properties.setReplyTo(null);

        EmailMessage message = EmailMessage.builder()
                .notificationId(UUID.randomUUID())
                .companyId(UUID.randomUUID())
                .recipient("client@example.com")
                .subject("Status Update")
                .textBody("System notification")
                .build();

        CommunicationResult result = smtpProvider.sendEmail(message);

        assertTrue(result.isSuccess());
        assertEquals(1, mailSender.sentMessages.size());
        MimeMessage sentMessage = mailSender.sentMessages.get(0);
        assertEquals("authenticated-account@gmail.com", ((jakarta.mail.internet.InternetAddress) sentMessage.getFrom()[0]).getAddress());
        assertEquals("Nexmool Alerts", ((jakarta.mail.internet.InternetAddress) sentMessage.getFrom()[0]).getPersonal());

        assertNotNull(sentMessage.getReplyTo());
        assertEquals("different-sender@gmail.com", ((jakarta.mail.internet.InternetAddress) sentMessage.getReplyTo()[0]).getAddress());
    }

    @Test
    @DisplayName("Should preserve existing Reply-To if explicitly configured even when Gmail sender is aligned")
    void testGmailSenderMismatchWithExplicitReplyTo() throws Exception {
        properties.setHost("smtp.gmail.com");
        properties.setUsername("authenticated-account@gmail.com");
        properties.setFromAddress("unaligned@gmail.com");
        properties.setReplyTo("explicit-support@mark2.in");

        EmailMessage message = EmailMessage.builder()
                .notificationId(UUID.randomUUID())
                .companyId(UUID.randomUUID())
                .recipient("client@example.com")
                .subject("Explicit Reply-To Test")
                .textBody("Hello")
                .build();

        CommunicationResult result = smtpProvider.sendEmail(message);

        assertTrue(result.isSuccess());
        assertEquals(1, mailSender.sentMessages.size());
        MimeMessage sentMessage = mailSender.sentMessages.get(0);
        assertEquals("authenticated-account@gmail.com", ((jakarta.mail.internet.InternetAddress) sentMessage.getFrom()[0]).getAddress());
        assertEquals("explicit-support@mark2.in", ((jakarta.mail.internet.InternetAddress) sentMessage.getReplyTo()[0]).getAddress());
    }
}
