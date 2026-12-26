package com.resonance.outbox;

/** Handles one kind of outbox event. May run twice for the same event, so it must be repeatable. */
public interface OutboxHandler {
    String type();
    void handle(String payload) throws Exception;
}
