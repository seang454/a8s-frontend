/**
 * Utility for sending alerts to Telegram via Bot API.
 */

export async function sendTelegramAlert(
  botToken: string,
  chatId: string,
  message: string,
) {
  if (!botToken || !chatId) {
    return false;
  }

  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: "HTML",
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Telegram API error:", errorData);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Failed to send Telegram alert:", error);
    return false;
  }
}

export function formatBackupStartedMessage(projectName: string, databaseName: string) {
  return `<b>🚀 Backup Started</b>\n\nProject: <code>${projectName}</code>\nDatabase: <code>${databaseName}</code>\n\nA scheduled backup has been initiated.`;
}

export function formatBackupFailedMessage(projectName: string, databaseName: string, error: string) {
  return `<b>⚠️ Backup Failed</b>\n\nProject: <code>${projectName}</code>\nDatabase: <code>${databaseName}</code>\n\nError: <i>${error}</i>`;
}
