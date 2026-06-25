const content = document.querySelector("#content");
const toc = document.querySelector("#toc");
const searchInput = document.querySelector("#searchInput");
const searchStatus = document.querySelector("#searchStatus");
const sidebar = document.querySelector("#sidebar");
const backdrop = document.querySelector("#backdrop");

const escapeHtml = (value) => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function inline(text) {
  const code = [];
  let html = escapeHtml(text).replace(/`([^`]+)`/g, (_, value) => {
    code.push(`<code>${value}</code>`);
    return `%%CODE${code.length - 1}%%`;
  });

  html = html
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/  $/, "<br>");

  return html.replace(/%%CODE(\d+)%%/g, (_, index) => code[Number(index)]);
}

function slugify(text, used) {
  const base = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "section";

  const count = used.get(base) || 0;
  used.set(base, count + 1);
  return count ? `${base}-${count + 1}` : base;
}

function isTableSeparator(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function cells(line) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(cell => cell.trim());
}

function startsBlock(lines, index) {
  const line = lines[index] || "";
  return !line.trim()
    || /^#{1,6}\s/.test(line)
    || /^```/.test(line)
    || /^>\s?/.test(line)
    || /^(-{3,}|\*{3,})\s*$/.test(line)
    || /^\s*[-*+]\s+/.test(line)
    || /^\s*\d+\.\s+/.test(line)
    || (line.includes("|") && isTableSeparator(lines[index + 1] || ""));
}

function renderMarkdown(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  const usedSlugs = new Map();
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) { index += 1; continue; }

    if (/^```/.test(line)) {
      const language = line.slice(3).trim();
      const block = [];
      index += 1;
      while (index < lines.length && !/^```/.test(lines[index])) block.push(lines[index++]);
      index += 1;
      html.push(`<pre><code${language ? ` data-language="${escapeHtml(language)}"` : ""}>${escapeHtml(block.join("\n"))}</code></pre>`);
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      const label = heading[2].replace(/\*\*/g, "").replace(/`/g, "");
      const id = slugify(label, usedSlugs);
      html.push(`<h${level} id="${id}" data-title="${escapeHtml(label)}">${inline(heading[2])}</h${level}>`);
      index += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      html.push("<hr>");
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) quote.push(lines[index++].replace(/^>\s?/, ""));
      html.push(`<blockquote><p>${inline(quote.join(" "))}</p></blockquote>`);
      continue;
    }

    if (line.includes("|") && isTableSeparator(lines[index + 1] || "")) {
      const head = cells(line);
      index += 2;
      const rows = [];
      while (index < lines.length && lines[index].includes("|") && lines[index].trim()) rows.push(cells(lines[index++]));
      html.push('<div class="table-wrap"><table><thead><tr>');
      head.forEach(cell => html.push(`<th>${inline(cell)}</th>`));
      html.push("</tr></thead><tbody>");
      rows.forEach(row => {
        html.push("<tr>");
        head.forEach((_, column) => html.push(`<td>${inline(row[column] || "")}</td>`));
        html.push("</tr>");
      });
      html.push("</tbody></table></div>");
      continue;
    }

    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+\.\s+(.+)$/);
    if (unordered || ordered) {
      const tag = ordered ? "ol" : "ul";
      const matcher = ordered ? /^\s*\d+\.\s+(.+)$/ : /^\s*[-*+]\s+(.+)$/;
      html.push(`<${tag}>`);
      while (index < lines.length) {
        const match = lines[index].match(matcher);
        if (!match) break;
        html.push(`<li>${inline(match[1])}</li>`);
        index += 1;
      }
      html.push(`</${tag}>`);
      continue;
    }

    const paragraph = [line.trim()];
    index += 1;
    while (index < lines.length && !startsBlock(lines, index)) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    html.push(`<p>${inline(paragraph.join(" "))}</p>`);
  }

  return html.join("\n");
}

function buildToc() {
  const headings = [...content.querySelectorAll("h1, h2, h3")].slice(1);
  toc.innerHTML = headings.map(heading => {
    const level = heading.tagName.slice(1);
    return `<a class="level-${level}" href="#${heading.id}" data-target="${heading.id}">${heading.dataset.title}</a>`;
  }).join("");

  const links = [...toc.querySelectorAll("a")];
  const observer = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting).at(-1);
    if (!visible) return;
    links.forEach(link => link.classList.toggle("active", link.dataset.target === visible.target.id));
  }, { rootMargin: "-15% 0px -75% 0px" });

  headings.forEach(heading => observer.observe(heading));
  links.forEach(link => link.addEventListener("click", closeMenu));
}

function clearMarks() {
  content.querySelectorAll("mark").forEach(mark => mark.replaceWith(document.createTextNode(mark.textContent)));
  content.normalize();
}

function searchDocument() {
  clearMarks();
  const query = searchInput.value.trim();
  if (query.length < 2) {
    searchStatus.textContent = "";
    return;
  }

  const nodes = [];
  const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue.trim() || node.parentElement.closest("code, pre")) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  while (walker.nextNode()) nodes.push(walker.currentNode);

  let matches = 0;
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  nodes.forEach(node => {
    const text = node.nodeValue;
    if (!pattern.test(text)) return;
    pattern.lastIndex = 0;
    const fragment = document.createDocumentFragment();
    let cursor = 0;
    for (const match of text.matchAll(pattern)) {
      fragment.append(text.slice(cursor, match.index));
      const mark = document.createElement("mark");
      mark.textContent = match[0];
      fragment.append(mark);
      cursor = match.index + match[0].length;
      matches += 1;
    }
    fragment.append(text.slice(cursor));
    node.replaceWith(fragment);
  });

  searchStatus.textContent = matches ? `${matches} kết quả` : "Không tìm thấy";
  content.querySelector("mark")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function closeMenu() {
  sidebar.classList.remove("open");
  backdrop.classList.remove("show");
  document.querySelector("#menuButton").setAttribute("aria-expanded", "false");
}

async function loadDocument() {
  try {
    const response = await fetch("./day21.md");
    if (!response.ok) throw new Error("Không đọc được file Markdown.");
    content.innerHTML = renderMarkdown(await response.text());
    content.setAttribute("aria-busy", "false");
    buildToc();
  } catch (error) {
    content.innerHTML = `<h2>Không thể tải tài liệu</h2><p>${escapeHtml(error.message)} Hãy mở demo qua máy chủ local bằng lệnh <code>npm start</code>.</p>`;
  }
}

let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(searchDocument, 180);
});

document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput.focus();
  }
  if (event.key === "Escape") {
    searchInput.value = "";
    searchDocument();
    closeMenu();
  }
});

document.querySelector("#themeButton").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("day21-theme", next);
});

document.querySelector("#printButton").addEventListener("click", () => window.print());
document.querySelector("#menuButton").addEventListener("click", () => {
  const open = sidebar.classList.toggle("open");
  backdrop.classList.toggle("show", open);
  document.querySelector("#menuButton").setAttribute("aria-expanded", String(open));
});
backdrop.addEventListener("click", closeMenu);

window.addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  document.querySelector("#progressBar").style.width = `${max > 0 ? (scrollY / max) * 100 : 0}%`;
}, { passive: true });

document.documentElement.dataset.theme = localStorage.getItem("day21-theme")
  || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

loadDocument();
