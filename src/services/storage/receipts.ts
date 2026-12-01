// Comprobantes de pago en el bucket privado `receipts`. Todo con el cliente de sesión: las
// políticas de Storage (solo admin) son la barrera real. Nunca se guarda ni se loguea una URL firmada.
import "server-only";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "receipts";
const SIGNED_URL_SECONDS = 60;

// La extensión sale del tipo ya validado, jamás del nombre que mandó el cliente.
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export interface ReceiptStorage {
  /** Sube el archivo a `payments/<uuid>.<ext>` y devuelve esa ruta. */
  upload(file: File): Promise<string>;
  /** URL firmada de 60 segundos. */
  signedUrl(path: string): Promise<string>;
}

export const receiptStorage: ReceiptStorage = {
  async upload(file) {
    const path = `payments/${crypto.randomUUID()}.${EXTENSIONS[file.type]}`;
    const supabase = await createClient();
    const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    return path;
  },

  async signedUrl(path) {
    const supabase = await createClient();
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, SIGNED_URL_SECONDS);
    if (error) throw error;
    return data.signedUrl;
  },
};
