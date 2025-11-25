import fs from "fs/promises";

export async function fileToBase64(filePath: string): Promise<string | null> {
  try {
    const file = await fs.readFile(filePath);
    return file.toString("base64");
  } catch (e) {
    console.error("Erro ao converter arquivo para base64:", e);
    return null;
  }
}