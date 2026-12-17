"use client";

import { useEffect, useState } from "react";
import {
  Link2, MessageCircle, Send, Share2, AtSign,
} from "lucide-react";

export function ShareLinks({
  path,
  title,
  label = "साझा करें",
}: {
  path: string;
  title: string;
  label?: string;
}) {
  const [shareUrl, setShareUrl] = useState(path);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setShareUrl(new URL(path, window.location.origin).toString());
  }, [path]);

  const text = `${title} ${shareUrl}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(text);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("इस लिंक को कॉपी करें:", shareUrl);
    }
  }

  async function openInstagram() {
    // Use the native share sheet on supported phones. Instagram itself does
    // not provide a universal browser URL for sharing a normal web link.
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: shareUrl });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
      } catch {
        window.prompt("Instagram पर साझा करने के लिए लिंक कॉपी करें:", shareUrl);
      }
    } else {
      window.prompt("Instagram पर साझा करने के लिए लिंक कॉपी करें:", shareUrl);
    }
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
  }

  return (
    <div className="share-tools" aria-label={label}>
      <span className="share-tools-label"><Share2 size={15} /> {label}</span>
      <a className="share-tool share-whatsapp" href={`https://wa.me/?text=${encodedText}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp पर साझा करें" title="WhatsApp">
        <MessageCircle size={15} /><span>WhatsApp</span>
      </a>
      <a className="share-tool share-facebook" href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`} target="_blank" rel="noopener noreferrer" aria-label="Facebook पर साझा करें" title="Facebook">
        <span className="share-brand-letter" aria-hidden="true">f</span><span>Facebook</span>
      </a>
      <a className="share-tool share-x" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodedUrl}`} target="_blank" rel="noopener noreferrer" aria-label="X पर साझा करें" title="X">
        <AtSign size={15} /><span>X</span>
      </a>
      <a className="share-tool share-threads" href={`https://www.threads.net/intent/post?text=${encodedText}`} target="_blank" rel="noopener noreferrer" aria-label="Threads पर साझा करें" title="Threads">
        <AtSign size={15} /><span>Threads</span>
      </a>
      <a className="share-tool share-telegram" href={`https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(title)}`} target="_blank" rel="noopener noreferrer" aria-label="Telegram पर साझा करें" title="Telegram">
        <Send size={15} /><span>Telegram</span>
      </a>
      <button className="share-tool share-instagram" type="button" onClick={openInstagram} aria-label="Instagram के लिए लिंक कॉपी करें" title="लिंक कॉपी करें और Instagram खोलें">
        <span className="share-brand-glyph" aria-hidden="true">◎</span><span>Instagram</span>
      </button>
      <button className="share-tool share-copy" type="button" onClick={copyLink} aria-label="लिंक कॉपी करें">
        <Link2 size={15} /><span>{copied ? "कॉपी हो गया" : "लिंक कॉपी"}</span>
      </button>
    </div>
  );
}
