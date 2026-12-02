import { useEffect, useState } from "react";

function parse() {
  const match = window.location.hash.match(/^#\/(commande|lien)\/([\w-]+)$/);
  return match ? { page: match[1], id: match[2] } : { page: "home", id: null };
}

export function useHashRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const onChange = () => { setRoute(parse()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export const navigate = (path) => { window.location.hash = path; };

export const linkUrl = (id) => `${window.location.origin}${window.location.pathname}#/lien/${id}`;
