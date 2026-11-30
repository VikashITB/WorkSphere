"""Small dependency-free Markdown-to-PDF generator for the submission reports."""
from pathlib import Path
import re
from io import BytesIO
from PIL import Image

ROOT = Path(__file__).parent


def clean(value: str) -> str:
    value = re.sub(r"\[([^]]+)\]\([^)]*\)", r"\1", value)
    value = value.replace("**", "").replace("`", "")
    value = value.replace("—", "-").replace("–", "-").replace("’", "'").replace("×", "x")
    return value.encode("latin-1", "replace").decode("latin-1")


def wrap(text: str, width: int = 92):
    words = text.split()
    lines, current = [], ""
    for word in words:
        if len(current) + len(word) + 1 <= width:
            current = f"{current} {word}".strip()
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines or [""]


def parse_markdown(path: Path):
    lines = path.read_text(encoding="utf-8").splitlines()
    title = next((clean(line[2:]) for line in lines if line.startswith("# ")), path.stem)
    sections = []
    current = []
    for line in lines:
        if line.startswith("## ") and current:
            sections.append(current)
            current = []
        current.append(line)
    if current:
        sections.append(current)
    return title, sections


def section_title(section):
    for line in section:
        if line.startswith("## "):
            return clean(line[3:])
    return ""


def content_lines(section):
    result = []
    in_code = False
    for raw in section:
        line = raw.rstrip()
        if line.startswith("## "):
            result.append((clean(line[3:]), "h2"))
        elif line.startswith("### "):
            result.append((clean(line[4:]), "h3"))
        elif line.startswith("---"):
            result.append(("", "rule"))
        elif line.startswith("```"):
            in_code = not in_code
        elif in_code:
            result.append((clean(line), "code"))
        elif line.startswith("|"):
            if not set(line.replace("|", "").replace("-", "").replace(":", "").strip()):
                continue
            cells = [clean(x.strip()) for x in line.strip("|").split("|")]
            result.append(("  |  ".join(cells), "table"))
        elif line.startswith("- ") or re.match(r"^\d+\. ", line):
            result.extend((f"  {clean(line)}", "body") for _ in [0])
        elif line.strip():
            result.extend((clean(part), "body") for part in wrap(clean(line)))
        else:
            result.append(("", "space"))
    return result


def esc(value):
    return value.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def make_pdf(markdown: Path, output: Path):
    title, sections = parse_markdown(markdown)
    toc = [section_title(section) for section in sections if section_title(section)]
    pages = []
    pages.append([("WORKSPHERE", "cover"), (title, "cover_title"), ("TAYANA ACADEMY | TECHNICAL HANDS-ON PROJECT ASSESSMENT", "cover_sub")])
    pages.append([("TABLE OF CONTENTS", "toc")])
    section_pages = {}
    for section in sections:
        section_pages[section_title(section)] = len(pages) + 1
        pages.append(content_lines(section))
    pages[1].extend([(f"{name}  ................................................  {section_pages[name]}", "toc_item") for name in toc])
    if markdown.name == "Assessment_01_Test_Evidence.md":
        pages.extend([
            [("ATTACHED SCREENSHOT 1", "h2"), ("member-dashboard-desktop.png - Team Member /member/dashboard", "body"), ("__IMAGE__:" + str(ROOT / "screenshots" / "member-dashboard-desktop.png"), "image")],
            [("ATTACHED SCREENSHOT 2", "h2"), ("admin-dashboard-mobile-devtools.png - Platform Administrator /admin/dashboard", "body"), ("__IMAGE__:" + str(ROOT / "screenshots" / "admin-dashboard-mobile-devtools.png"), "image")],
            [("ATTACHED SCREENSHOT 3", "h2"), ("owner-dashboard-desktop.png - Organization Owner /owner/dashboard", "body"), ("__IMAGE__:" + str(ROOT / "screenshots" / "owner-dashboard-desktop.png"), "image")],
            [("ATTACHED SCREENSHOT 4", "h2"), ("manager-projects-desktop.png - Project Manager /manager/projects", "body"), ("__IMAGE__:" + str(ROOT / "screenshots" / "manager-projects-desktop.png"), "image")],
        ])

    # Split overlong sections into additional pages while preserving readable spacing.
    final_pages = []
    for page in pages:
        if len(page) <= 44:
            final_pages.append(page)
        else:
            for i in range(0, len(page), 44):
                final_pages.append(page[i:i + 44])
    pages = final_pages

    objects = []
    def add(obj):
        objects.append(obj)
        return len(objects)

    catalog = add(None)
    pages_obj = add(None)
    font = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    font_bold = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")
    page_refs = []
    for index, page in enumerate(pages, 1):
        commands = ["q", "0.16 0.22 0.34 rg", "30 806 535 3 re", "f", "Q"]
        y = 778
        for text, kind in page:
            if kind == "image":
                image_path = text[len("__IMAGE__:"):]
                with Image.open(image_path) as source:
                    image = source.convert("RGB")
                    image.thumbnail((500, 650))
                    buffer = BytesIO()
                    image.save(buffer, format="JPEG", quality=84)
                    jpeg = buffer.getvalue()
                    image_obj = add(f"<< /Type /XObject /Subtype /Image /Width {image.width} /Height {image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length {len(jpeg)} >>\nstream\n".encode("latin-1") + jpeg + b"\nendstream")
                    commands += [f"q {image.width} 0 0 {image.height} 48 80 cm /Im{image_obj} Do Q"]
                continue
            if kind == "rule":
                commands += ["0.82 0.84 0.89 RG", f"45 {y} m 550 {y} l S"]
                y -= 16
                continue
            size = {"cover": 11, "cover_title": 28, "cover_sub": 10, "toc": 18, "toc_item": 10, "h2": 18, "h3": 13, "code": 8, "table": 8, "body": 9.5, "space": 5}.get(kind, 9.5)
            color = "0.16 0.22 0.34" if kind in {"cover", "cover_title", "toc", "h2", "h3"} else "0.25 0.29 0.36"
            font_id = font_bold if kind in {"cover", "cover_title", "toc", "h2", "h3", "toc_item"} else font
            x = 48 if kind not in {"cover", "cover_title", "cover_sub"} else 65
            if kind == "cover_title":
                y = 500
            elif kind == "cover_sub":
                y = 455
            elif kind == "cover":
                y = 560
            commands += [f"{color} rg", f"BT /F{2 if font_id == font_bold else 1} {size} Tf {x} {y} Td ({esc(text)}) Tj ET"]
            y -= 24 if kind in {"h2", "h3", "toc", "cover_title"} else (15 if kind not in {"space"} else 7)
            if y < 58:
                break
        commands += ["0.45 0.48 0.55 rg", f"BT /F1 8 Tf 48 30 Td (WorkSphere - Assessment 01 | Page {index} of {len(pages)}) Tj ET"]
        stream = "\n".join(commands).encode("latin-1", "replace")
        stream_obj = add(f"<< /Length {len(stream)} >>\nstream\n{stream.decode('latin-1')}\nendstream")
        image_resources = ""
        for text, kind in page:
            if kind == "image":
                # The most recent image object is the one placed on this page.
                image_resources = f" /XObject << /Im{image_obj} {image_obj} 0 R >>"
        page_refs.append(add(f"<< /Type /Page /Parent {pages_obj} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 {font} 0 R /F2 {font_bold} 0 R >>{image_resources} >> /Contents {stream_obj} 0 R >>"))
    objects[pages_obj - 1] = f"<< /Type /Pages /Kids [{' '.join(f'{ref} 0 R' for ref in page_refs)}] /Count {len(page_refs)} >>"
    objects[catalog - 1] = f"<< /Type /Catalog /Pages {pages_obj} 0 R >>"

    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("wb") as handle:
        handle.write(b"%PDF-1.4\n")
        offsets = [0]
        for number, obj in enumerate(objects, 1):
            offsets.append(handle.tell())
            if isinstance(obj, bytes):
                handle.write(f"{number} 0 obj\n".encode("latin-1")); handle.write(obj); handle.write(b"\nendobj\n")
            else:
                handle.write(f"{number} 0 obj\n{obj}\nendobj\n".encode("latin-1"))
        xref = handle.tell()
        handle.write(f"xref\n0 {len(objects)+1}\n0000000000 65535 f \n".encode())
        for offset in offsets[1:]:
            handle.write(f"{offset:010d} 00000 n \n".encode())
        handle.write(f"trailer\n<< /Size {len(objects)+1} /Root {catalog} 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())


make_pdf(ROOT / "Assessment_01_WorkSphere_Documentation.md", ROOT / "Assessment_01_WorkSphere_Documentation.pdf")
make_pdf(ROOT / "Assessment_01_Test_Evidence.md", ROOT / "Assessment_01_Test_Evidence.pdf")
print("Generated submission PDFs")
