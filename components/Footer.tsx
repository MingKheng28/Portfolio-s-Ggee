import { site } from "@/content/site";

export function Footer() {
  return <footer className="footer"><a className="brand" href="#home">{site.name}</a><span>Independent creative portfolio</span><a href="#home">Back to top ↑</a></footer>;
}
