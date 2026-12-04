import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { Platform } from "react-native";
import { client } from "./client";
import { checked } from "./data";
import { validateMedia } from "../../../src/lib/official";
export async function uploadDocument(user: string, subtitles = false) {
  const r = await DocumentPicker.getDocumentAsync({
    type: subtitles ? "*/*" : ["application/pdf", "image/jpeg", "image/png"],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (r.canceled) return null;
  const a = r.assets[0],
    bytes =
      Platform.OS === "web"
        ? await (await fetch(a.uri)).arrayBuffer()
        : await new File(a.uri).arrayBuffer();
  const mime = subtitles ? "text/vtt" : (a.mimeType ?? "application/pdf");
  if (
    bytes.byteLength > (subtitles ? 1 : 10) * 1024 * 1024 ||
    !bytes.byteLength
  )
    throw new Error("File is empty or exceeds the size limit.");
  if (mime === "application/pdf") {
    if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-")
      throw new Error("Choose a valid PDF.");
  } else validateMedia(new Uint8Array(bytes), mime);
  const path = `${user}/${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await checked(
    client!.storage
      .from(subtitles ? "worksays-official" : "worksays-verification")
      .upload(path, bytes, { contentType: mime }),
  );
  return { path, mime, bytes: bytes.byteLength, name: a.name };
}
