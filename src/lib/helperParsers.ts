import { Message } from "whatsapp-chat-parser";

interface PollOption {
  msg: string;
  votes: number;
}

interface EventLocation {
  latitude: number;
  longitude: number;
}
type PollMessage = Message & {
  type: "poll";
  options: PollOption[];
};

type EventMessage = Message & {
  type: "event";
  startTime: number;
  cancelled: boolean;
  location: EventLocation;
};

type TextMessage = Message & {
  type: "text";
};

type ProcessedMessage = PollMessage | EventMessage | TextMessage;

/**
 * Processes a list of messages to identify and parse Polls and Events.
 * @param messages - Array of raw Message objects
 * @returns Array of ProcessedMessage objects
 */
export function processMessageTypes(messages: Message[]): ProcessedMessage[] {
  return messages.map((msg) => {
    const content = msg.message;

    // --- CHECK FOR POLL ---
    if (content.startsWith("POLL:")) {
      const lines = content.split("\n");

      // Extract the actual question/message
      const pollQuestion = lines[1] ? lines[1].trim() : "Untitled Poll";

      // Parse options
      const options: PollOption[] = [];
      const optionRegex = /^OPTION: (.+) \((\d+) votes?\)$/;

      lines.forEach((line) => {
        const match = line.trim().match(optionRegex);
        if (match) {
          options.push({
            msg: match[1],
            votes: parseInt(match[2], 10),
          });
        }
      });

      return {
        ...msg,
        type: "poll",
        message: pollQuestion,
        options: options,
      };
    }

    // --- CHECK FOR EVENT ---
    if (content.startsWith("EVENT:")) {
      const lines = content.split("\n");

      // Line 0: EVENT: event name
      const firstLineParts = lines[0].split("EVENT:");
      const eventName = firstLineParts[1]
        ? firstLineParts[1].trim()
        : "Untitled Event";

      // Default values
      let startTime = 0;
      let cancelled = false;
      let location: EventLocation = { latitude: 0, longitude: 0 };

      // Parse fields line by line
      lines.forEach((line) => {
        const trimmed = line.trim();

        if (trimmed.startsWith("Event Start time:")) {
          const timeStr = trimmed.replace("Event Start time:", "").trim();
          startTime = parseInt(timeStr, 10);
        } else if (trimmed.startsWith("Event Cancelled:")) {
          const cancelStr = trimmed.replace("Event Cancelled:", "").trim();
          cancelled = cancelStr.toLowerCase() === "true";
        } else if (trimmed.startsWith("Event Location Point:")) {
          // Regex to extract lat and long from: LocationPoint(latitude=0.0, longitude=0.0)
          const locRegex = /latitude=([0-9.-]+), longitude=([0-9.-]+)/;
          const match = trimmed.match(locRegex);
          if (match) {
            location = {
              latitude: parseFloat(match[1]),
              longitude: parseFloat(match[2]),
            };
          }
        }
      });

      return {
        ...msg,
        type: "event",
        message: eventName,
        startTime,
        cancelled,
        location,
      };
    }

    return {
      ...msg,
      type: "text",
    };
  });
}
