import { parseChatFile } from "@/lib/utils";
import { Message } from "whatsapp-chat-parser";

export default function parseStats(fileContents: {
  content: string;
  filename: string;
}) {
  const messages = parseChatFile(fileContents.content);
  const realParticipants: Set<string> = new Set(
    messages
      .map((msg) => msg.author)
      .filter(
        (msg): msg is string =>
          msg != null && msg !== "ERROR" && msg !== "Meta AI",
      ),
  );
  const topSenders = messages.reduce(
    (acc, msg) => {
      if (msg.author && realParticipants.has(msg.author)) {
        acc[msg.author] = (acc[msg.author] || 0) + 1;
      }
      return acc;
    },
    {} as Record<string, number>,
  );

  const topSender = topSenders
    ? Object.entries(topSenders).reduce((a, b) => (a[1] > b[1] ? a : b))[0]
    : "N/A";

  const bottomSender = topSenders
    ? Object.entries(topSenders).reduce((a, b) => (a[1] < b[1] ? a : b))[0]
    : "N/A";

  return {
    messages,
    realParticipants,
    topSenders,
    topSender,
    bottomSender,
  };
}

// HERE IS THE REAL FUNCTION

export function parseStatsNew(fileContents: {
  content: string;
  filename: string;
}) {
  const messages = parseChatFile(fileContents.content);
  const { systemParticipants, allParticipants, realParticipants } =
    getBasics(messages);

  // Loop preparations
  const messageCountByAuthor: Record<string, number> = {};
  const avarageMessageLengthByAuthor: Record<string, number> = {};
  const mediaMessageCountByAuthor: Record<string, number> = {};
  const linkMessageCountByAuthor: Record<string, number> = {};
  const emojiUsageByAuthor: Record<string, number> = {};
  const wordCountByAuthor: Record<string, number> = {};
  // ...

  // THE BIG LOOP
  for (const msg of messages) {
  }

  return {};
}

function getBasics(messages: Message[]) {
  const systemParticipants = new Set(["SYSTEM", "ERROR", "Meta AI"]);

  const allParticipants: Set<string> = new Set(
    messages.map((msg) => msg.author ?? "SYSTEM"),
  );

  const realParticipants: Set<string> =
    allParticipants.difference(systemParticipants);

  return { systemParticipants, allParticipants, realParticipants };
}
