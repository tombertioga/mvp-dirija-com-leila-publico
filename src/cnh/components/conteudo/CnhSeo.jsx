import { useEffect } from "react";

function setMeta(key, content, attr = "name") {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export default function CnhSeo({
  title,
  description,
  path = "/minha-primeira-cnh",
  noindex = false,
  ogTitle = title,
  ogDescription = description,
}) {
  useEffect(() => {
    const origin = window.location.origin;
    const canonicalUrl = `${origin}${path}`;

    document.title = title;
    setMeta("description", description);
    setLink("canonical", canonicalUrl);

    setMeta("og:type", "website", "property");
    setMeta("og:title", ogTitle || title, "property");
    setMeta("og:description", ogDescription || description, "property");
    setMeta("og:url", canonicalUrl, "property");

    setMeta("robots", noindex ? "noindex, nofollow" : "index, follow");
  }, [title, description, path, noindex, ogTitle, ogDescription]);

  return null;
}