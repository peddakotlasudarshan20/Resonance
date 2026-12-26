package com.resonance.outbox;

import com.resonance.common.ResonanceProperties;
import java.util.Map;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Lazy;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

/** Queues invitation email when SMTP is configured. Without it the inviter copies the link, and the screen says so. */
@Component
public class InvitationMail implements OutboxHandler {
    private final Outbox outbox;
    private final ObjectProvider<JavaMailSender> sender;
    private final ObjectMapper json;
    private final String from;
    private final boolean enabled;

    public InvitationMail(@Lazy Outbox outbox, ObjectProvider<JavaMailSender> sender, ObjectMapper json, ResonanceProperties p, @Value("${spring.mail.host:}") String host) {
        this.outbox = outbox;
        this.sender = sender;
        this.json = json;
        this.from = p.mailFrom();
        this.enabled = !host.isBlank() && !from.isBlank();
    }

    public boolean send(String to, String subject, String text) {
        if (enabled) outbox.send(type(), json.writeValueAsString(Map.of("to", to, "subject", subject.replaceAll("[\\r\\n]", " "), "text", text)));
        return enabled;
    }

    @Override public String type() { return "INVITATION_MAIL"; }

    @Override
    public void handle(String payload) {
        var m = json.readTree(payload);
        var message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(m.get("to").asString());
        message.setSubject(m.get("subject").asString());
        message.setText(m.get("text").asString());
        sender.getObject().send(message);
    }
}
