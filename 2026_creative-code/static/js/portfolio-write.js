const config = document.querySelector("#portfolio-write-config").dataset;
const portfolio = document.querySelector(".portfolio");
const prefix = "portfolio-slide";
// The editor is served from the site's js directory, including any deployment prefix.
const siteRoot = new URL("../", import.meta.url);
const catalogs = { image: [], video: [] };
for (const path of JSON.parse(config.media).sort((a, b) => a.localeCompare(b))) {
    catalogs[/\.(mp4|webm|ogv|mov|m4v)$/i.test(path) ? "video" : "image"].push(path);
}
const fieldLabels = {
    image: "Media",
    footer: "Footer (Markdown)",
    "image-width": "Image width (%)",
    "title-callout": "Top-left title",
    flip: "Image on the right",
};
const types = {
    [prefix]: ["Background and text", "background", "eyebrow", "image", "detail", "caption", "body"],
    [prefix + "-cover"]: ["Cover", "background", "footer"],
    [prefix + "-split"]: ["Split", "image", "caption", "image-width", "flip", "body"],
    [prefix + "-columns"]: ["Project cards", "body"],
    [prefix + "-image-strip"]: ["Image strip"],
    [prefix + "-summary"]: ["Project summary", "background", "body"],
};
const videoFields = { background: "background_video", image: "video", detail: "detail_video" };
const booleanFields = new Set(["title-callout", "flip"]);

function element(tag, attributes = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, attributes);
    node.append(...children.filter(child => child != null));
    return node;
}

function asset(path) {
    if (!path) return "";
    try {
        const url = new URL(path.replace(/^\//, ""), siteRoot);
        return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    } catch {
        return "";
    }
}

function cardLink({ link, title }) {
    const target = link?.trim();
    const href = target && !target.startsWith("//") ? asset(target) : "";
    if (!href) return null;
    const anchor = element("a", { href }, "View project");
    if (title) anchor.setAttribute("aria-label", "View project: " + title);
    return anchor;
}

function image(path, alt = "", className = "") {
    if (!path) return null;
    return element("img", { src: asset(path), alt, className });
}

function media({ image: path, alt, video }, className = "") {
    const classes = extra => [className, extra].filter(Boolean).join(" ");
    const poster = image(path, alt, classes(video ? "portfolio-slide-poster" : ""));
    if (!video) return [poster];
    const loop = element("video", {
        className: classes(path ? "portfolio-slide-loop" : ""),
        src: asset(video),
        autoplay: true,
        muted: true,
        loop: true,
        playsInline: true,
    });
    if (path) loop.poster = asset(path);
    if (alt) loop.setAttribute("aria-label", alt);
    return [loop, poster];
}

// Preview the paragraph, emphasis, and link syntax used by the existing decks.
function inlineMarkdown(text) {
    const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\((?:https?:\/\/|\/)[^)]+\))/g);
    return parts.map(part => {
        if (part.startsWith("**") && part.endsWith("**")) {
            return element("strong", {}, part.slice(2, -2));
        }
        if (part.startsWith("*") && part.endsWith("*")) {
            return element("em", {}, part.slice(1, -1));
        }
        const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+|\/(?!\/)[^)]+)\)$/);
        return link ? element("a", { href: link[2] }, link[1]) : part;
    });
}

function paragraphs(body) {
    const text = body.replace(/<!--[^]*?-->/g, "").trim();
    return text ? text.split(/\n\s*\n/).map(line => element("p", {}, ...inlineMarkdown(line))) : [];
}

function markdownBlocks(body) {
    return body.split(/^(###\s+[^\n]+)$/m).flatMap(block => {
        if (block.startsWith("### ")) return [element("h3", {}, ...inlineMarkdown(block.slice(4).trim()))];
        return paragraphs(block);
    });
}

function csv(value, delimiter = ",") {
    return value ? value.split(delimiter).map(item => item.trim()) : [];
}

function stripItems(params) {
    const videos = csv(params.videos);
    const descriptions = csv(params.alts, "|");
    const images = csv(params.images);
    return Array.from({ length: Math.max(images.length, videos.length) }, (_, index) => ({
        image: images[index] || "",
        alt: descriptions[index] || "",
        video: videos[index] || "",
    }));
}

function preview(slide) {
    const p = slide.params;
    const type = slide.type;
    const section = element("section", { className: prefix });
    if (type !== prefix) section.classList.add(type);
    if (p["title-callout"]) {
        const callout = element("span", { className: "portfolio-title-callout" }, p.title || "");
        callout.setAttribute("aria-hidden", "true");
        section.append(callout);
    }
    const heading = element("h2", {}, p.title || "");
    const copy = element("div", { className: "portfolio-slide-content" }, heading, ...paragraphs(slide.body));
    const caption = p.caption ? element("figcaption", {}, p.caption) : null;

    const backdrop = () => media({ image: p.background, video: p.background_video,
        alt: type === prefix + "-cover" ? p.alt : "" }, "portfolio-slide-background");

    switch (type) {
    case prefix + "-cover":
        section.append(...backdrop().filter(Boolean), heading);
        if (p.footer) section.append(element("p", {}, ...inlineMarkdown(p.footer)));
        break;
    case prefix + "-split":
        section.classList.toggle("portfolio-slide-flipped", Boolean(p.flip));
        section.style.setProperty("--portfolio-image-width", (p["image-width"] ?? 60) + "%");
        section.append(element("figure", {}, ...media(p), caption), copy);
        break;
    case prefix + "-columns": {
        const cards = element("div", { className: "portfolio-slide-items" });
        for (const card of slide.items) {
            cards.append(element("article", { className: "portfolio-slide-item" },
                ...media(card.params), element("h3", {}, card.params.title || ""),
                element("div", { className: "portfolio-card-copy" }, ...markdownBlocks(card.body),
                    cardLink(card.params))));
        }
        section.append(heading, cards);
        if (slide.body.trim()) section.append(element("div", { className: "portfolio-columns-copy" }, ...markdownBlocks(slide.body)));
        break;
    }
    case prefix + "-image-strip":
        section.setAttribute("aria-label", p.title || "");
        for (const item of stripItems(p)) section.append(element("div", {}, ...media(item)));
        break;
    case prefix + "-summary": {
        section.append(...backdrop().filter(Boolean));
        section.append(heading, element("div", { className: "portfolio-summary-copy" }, ...markdownBlocks(slide.body)));
        break;
    }
    default: {
        section.append(...backdrop().filter(Boolean));
        if (p.eyebrow) copy.prepend(element("p", { className: "portfolio-slide-eyebrow" }, p.eyebrow));
        section.append(copy);
        if (p.image || p.video) {
            section.classList.add(prefix + "-feature");
            section.append(element("figure", { className: "portfolio-slide-media" },
                ...media(p, "portfolio-slide-image"), ...media({
                    image: p.detail, alt: p.detail_alt, video: p.detail_video,
                }, "portfolio-slide-detail"), caption));
        }
    }
    }
    return section;
}

function readSlide(node) {
    const slide = JSON.parse(node.dataset.portfolioWrite);
    slide.items = Array.from(node.querySelectorAll(".portfolio-slide-item[data-portfolio-write]"), readSlide);
    return slide;
}

function migrateDraftSlide(slide) {
    const p = slide.params;
    if (slide.type === prefix + "-columns") delete p.columns;
    if (slide.type !== prefix + "-summary" || !["role", "credit", "project-type"].some(key => key in p)) {
        return slide;
    }
    const sections = [
        ["Role", p.role ? "**" + p.role + "**" : ""],
        ["Credit", p.credit],
        ["Summary", slide.body.trim()],
        ["Type", p["project-type"]],
    ];
    slide.body = sections.filter(([, text]) => text).map(([title, text]) => "### " + title + "\n\n" + text).join("\n\n");
    for (const key of ["role", "credit", "project-type"]) delete p[key];
    return slide;
}

const originals = Array.from(portfolio.querySelectorAll(":scope > .portfolio-slide[data-portfolio-write]"));
const slides = originals.map(readSlide);
const source = JSON.stringify(slides);
const storageKey = "portfolio-write:" + config.route;
try {
    const draft = JSON.parse(localStorage.getItem(storageKey));
    if (draft) {
        const previousSource = JSON.stringify(JSON.parse(draft.source).map(migrateDraftSlide));
        if (previousSource === source) slides.splice(0, slides.length, ...draft.slides.map(migrateDraftSlide));
    }
} catch {
    // The editor can still export when local storage is unavailable.
}

function saveDraft() {
    try {
        localStorage.setItem(storageKey, JSON.stringify({ source, slides }));
    } catch {
        // The download remains available.
    }
}

function button(label, action) {
    const node = element("button", { type: "button" }, label);
    node.addEventListener("click", action);
    return node;
}

function mediaPicker(label, image, video, change, required) {
    const selected = { image: image || "", video: video || "" };
    const kind = element("select");
    kind.append(new Option("Image", "image"), new Option("Video", "video"));
    kind.value = video ? "video" : "image";
    const select = element("select");
    let paths = [];

    function populate(selectFirst = required) {
        const value = selected[kind.value];
        paths = [...catalogs[kind.value]];
        if (value && !paths.includes(value)) paths.unshift(value);
        select.replaceChildren(...paths.map(path => new Option(path, path)));
        if (!required) select.add(new Option("None", ""), 0);
        select.value = value || (selectFirst ? paths[0] || "" : "");
    }

    function commit() {
        if (required && !select.value) return;
        selected[kind.value] = select.value;
        if (kind.value === "image") change(select.value, "");
        else change(select.value && select.value === video ? image || "" : "", select.value);
    }

    kind.addEventListener("change", () => {
        populate(true);
        commit();
    });
    select.addEventListener("change", commit);
    function move(offset) {
        if (!paths.length) return;
        const current = paths.indexOf(select.value);
        const index = current < 0 ? (offset < 0 ? paths.length - 1 : 0) : (current + offset + paths.length) % paths.length;
        select.value = paths[index];
        commit();
    }

    populate();
    return element("div", {},
        element("label", {}, label + " type", kind),
        element("label", {}, label + " file", select),
        element("div", { className: "portfolio-write-buttons" },
            button("Previous", () => move(-1)), button("Next", () => move(1))));
}

function field(key, value, change) {
    const label = fieldLabels[key] || key[0].toUpperCase() + key.slice(1);
    if (booleanFields.has(key)) {
        const input = element("input", { type: "checkbox", checked: Boolean(value) });
        input.addEventListener("change", () => change(input.checked));
        return element("label", { className: "portfolio-write-checkbox" }, input, label);
    }
    const numeric = key === "image-width";
    const input = key === "body" ? element("textarea", { rows: 4 }) : element("input", { type: numeric ? "number" : "text" });
    if (numeric) {
        input.min = "1";
        input.max = "99";
        input.step = "any";
    }
    input.value = value ?? (key === "image-width" ? 60 : "");
    input.addEventListener("input", () => {
        if (numeric && (!input.value || !input.validity.valid)) return;
        change(numeric ? input.valueAsNumber : input.value);
    });
    return element("label", {}, key === "body" ? "Text (Markdown)" : label, input);
}

function bindFields(model, keys, refresh, requiredImage = false) {
    return keys.map(key => {
        const videoKey = videoFields[key];
        if (videoKey) {
            const label = fieldLabels[key] || key[0].toUpperCase() + key.slice(1);
            return mediaPicker(label, model.params[key], model.params[videoKey], (image, video) => {
                model.params[key] = image;
                model.params[videoKey] = video;
                refresh();
            }, requiredImage);
        }
        return field(key, key === "body" ? model.body : model.params[key], value => {
            if (key === "body") model.body = value;
            else model.params[key] = value;
            refresh();
        });
    });
}

function updateStrip(params, items) {
    params.images = items.map(item => item.image).join(", ");
    params.alts = items.map(item => item.alt).join(" | ");
    params.videos = items.map(item => item.video).join(", ");
}

function controls(slide, index, refresh, reconfigure) {
    const panel = element("div", { className: "portfolio-write-panel" });
    const select = element("select");
    for (const [type, [label]] of Object.entries(types)) select.add(new Option(label, type));
    select.value = slide.type;
    const changeType = (type, control) => {
        const p = slide.params;
        const firstImage = p.image || p.background || csv(p.images)[0];
        slide.type = type;
        if (!p.background && firstImage) p.background = firstImage;
        if (!p.image && firstImage) p.image = firstImage;
        if (!p.images && !p.videos && slide.type === prefix + "-image-strip") p.images = firstImage || catalogs.image[0];
        reconfigure(control);
    };
    select.dataset.slideTypeControl = "select";
    select.addEventListener("change", () => changeType(select.value, "select"));
    const slideTypes = Object.keys(types);
    const moveType = (offset, control) => {
        const current = slideTypes.indexOf(slide.type);
        changeType(slideTypes[(current + offset + slideTypes.length) % slideTypes.length], control);
    };
    const previousType = button("Previous", () => moveType(-1, "previous"));
    previousType.dataset.slideTypeControl = "previous";
    previousType.setAttribute("aria-label", "Previous slide type");
    const nextType = button("Next", () => moveType(1, "next"));
    nextType.dataset.slideTypeControl = "next";
    nextType.setAttribute("aria-label", "Next slide type");
    panel.append(element("h2", {}, "Slide " + (index + 1)), element("label", {}, "Slide type", select),
        element("div", { className: "portfolio-write-buttons" }, previousType, nextType),
        ...bindFields(slide, ["title", "title-callout", ...types[slide.type].slice(1)], refresh));

    if (slide.type === prefix + "-image-strip") {
        const items = stripItems(slide.params);
        const update = () => { updateStrip(slide.params, items); refresh(); };
        items.forEach((item, itemIndex) => {
            const group = element("fieldset", {}, element("legend", {}, "Column " + (itemIndex + 1)),
                ...bindFields({ params: item }, ["image"], update, true));
            if (items.length > 1) group.append(button("Remove column", () => {
                items.splice(itemIndex, 1);
                updateStrip(slide.params, items);
                reconfigure();
            }));
            panel.append(group);
        });
        panel.append(button("Add media column", () => {
            items.push({ image: catalogs.image[0] || "", alt: "", video: "" });
            updateStrip(slide.params, items);
            reconfigure();
        }));
    }
    if (slide.type === prefix + "-columns") {
        slide.items.forEach((item, itemIndex) => {
            panel.append(element("fieldset", {}, element("legend", {}, "Card " + (itemIndex + 1)),
                ...bindFields(item, ["title", "image", "link", "body"], refresh),
                button("Remove card", () => { slide.items.splice(itemIndex, 1); reconfigure(); })));
        });
        panel.append(button("Add card", () => {
            slide.items.push({ type: prefix + "-item", params: { title: "Project", image: catalogs.image[0] || "" }, body: "" });
            reconfigure();
        }));
    }
    return panel;
}

function slideMarkdown(slide) {
    const keys = slide.type === prefix + "-item"
        ? ["title", "image", "alt", "link"]
        : ["title", "title-callout", "hidden", ...types[slide.type].slice(1)];
    keys.push(...keys.filter(key => videoFields[key]).map(key => videoFields[key]));
    if (slide.type === prefix) keys.push("alt", "detail_alt");
    if ([prefix + "-cover", prefix + "-split"].includes(slide.type)) keys.push("alt");
    if (slide.type === prefix + "-image-strip") keys.push("images", "videos", "alts");
    const options = keys.filter(key => key !== "body" && slide.params[key] !== undefined && slide.params[key] !== "")
        .map(key => key + "=" + JSON.stringify(slide.params[key]));
    const opening = "{{< " + [slide.type, ...options].join(" ") + " >}}";
    if ([prefix + "-cover", prefix + "-image-strip"].includes(slide.type)) return opening;
    const body = slide.type === prefix + "-columns" ? [...slide.items.map(slideMarkdown), slide.body].filter(Boolean).join("\n") : slide.body;
    return opening + "\n" + body + "\n{{< /" + slide.type + " >}}";
}

function deckMarkdown() {
    const basePath = siteRoot.pathname;
    const route = "/" + config.route.slice(basePath.length);
    const frontMatter = [
        "+++", "draft = false", "title = " + JSON.stringify(config.title),
        "url = " + JSON.stringify(route), 'type = "portfolio"', 'layout = "portfolio-page"',
        "no_sidebar = true",
    ];
    if (config.pdf) frontMatter.push("pdf_path = " + JSON.stringify(config.pdf));
    frontMatter.push("+++", "");
    return frontMatter.join("\n") + "\n" + slides.map(slideMarkdown).join("\n\n") + "\n";
}

function downloadMarkdown() {
    const blob = new Blob([deckMarkdown()], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    element("a", { href: url, download: config.slug + ".md" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function parseParams(source) {
    const params = {};
    const argument = /^([\w-]+)\s*=\s*("(?:\\.|[^"\\])*"|'[^']*'|[^\s]+)(?=\s|$)/;
    let rest = source.trim();
    while (rest) {
        const match = rest.match(argument);
        if (!match) throw new Error("Check the slide options near “" + rest.slice(0, 40) + "”.");
        const [, key, value] = match;
        if (value.startsWith('"')) params[key] = JSON.parse(value);
        else if (value.startsWith("'")) params[key] = value.slice(1, -1);
        else if (value === "true" || value === "false") params[key] = value === "true";
        else if (/^\d+(?:\.\d+)?$/.test(value) && key === "image-width") params[key] = Number(value);
        else params[key] = value;
        rest = rest.slice(match[0].length).trimStart();
    }
    return params;
}

function parseDeck(markdown) {
    const text = markdown.trim().replace(/^(\+\+\+|---)[ \t]*\r?\n(?:[^\n]*\n)*?\1[ \t]*(?:\r?\n|$)/, "");
    const tag = /<!--[^]*?-->|\{\{<\s*(\/?)(portfolio-slide(?:-[a-z-]+)?)(?=\s|>)((?:"(?:\\.|[^"\\])*"|'[^']*'|[^"'])*?)>\}\}/g;
    const standalone = new Set([prefix + "-cover", prefix + "-image-strip"]);
    const deck = [];
    let parent = null;
    let current = null;
    let parentTextStart = 0;

    for (const match of text.matchAll(tag)) {
        const [, closing, type, options] = match;
        if (!type) continue;
        if (closing) {
            if (current?.type === type) {
                current.body = text.slice(current.bodyStart, match.index).trim();
                delete current.bodyStart;
                current = null;
                if (parent) parentTextStart = match.index + match[0].length;
            } else if (!current && parent?.type === type) {
                parent.body = (parent.body + text.slice(parentTextStart, match.index)).trim();
                parent = null;
            } else {
                throw new Error("Unexpected closing shortcode “" + type + "”.");
            }
            continue;
        }
        const item = type === prefix + "-item";
        if (!item && !Object.hasOwn(types, type)) throw new Error("Unknown slide type “" + type + "”.");
        if (current || item !== Boolean(parent)) {
            throw new Error("Check the slide boundaries near “" + type + "”.");
        }
        const params = parseParams(options);
        if (type === prefix + "-image-strip") {
            const items = stripItems(params);
            if (!items.length || items.some(item => !item.image && !item.video)) {
                throw new Error("An image strip needs an image or video in every column.");
            }
        }
        if (type === prefix + "-split" && "image-width" in params &&
            !(Number(params["image-width"]) > 0 && Number(params["image-width"]) < 100)) {
            throw new Error("Split image width must be between 0 and 100.");
        }
        const slide = { type, params, body: "", items: [] };
        if (item) {
            parent.body += text.slice(parentTextStart, match.index);
            parent.items.push(slide);
        }
        else deck.push(slide);
        if (type === prefix + "-columns") {
            parent = slide;
            parentTextStart = match.index + match[0].length;
        } else if (!standalone.has(type)) {
            current = slide;
            current.bodyStart = match.index + match[0].length;
        }
    }

    if (current || parent) throw new Error("A slide is missing its closing shortcode.");
    if (!deck.length) throw new Error("Paste Markdown containing at least one portfolio slide.");
    return deck.map(migrateDraftSlide);
}

function showMarkdownDialog(mode, contents = "") {
    const paste = mode === "paste";
    const dialog = element("dialog", { className: "portfolio-markdown-dialog" });
    const title = element("h2", { id: "portfolio-markdown-heading" }, paste ? "Paste Markdown" : "Copy Markdown");
    dialog.setAttribute("aria-labelledby", title.id);
    const input = element("textarea", { value: contents, readOnly: !paste, rows: 14 });
    const error = element("p", { className: "portfolio-markdown-error" });
    error.setAttribute("role", "alert");
    const actions = element("div", { className: "portfolio-write-buttons" }, button("Close", () => dialog.close()));
    if (paste) actions.append(button("Replace draft", () => {
        try {
            const deck = parseDeck(input.value);
            replaceDraft(deck);
            status.textContent = "Markdown pasted.";
            dialog.close();
        } catch (problem) {
            error.textContent = problem.message;
            input.focus();
        }
    }));
    dialog.append(title, element("label", {}, paste ? "Paste a deck to replace the current draft." : "Select and copy the Markdown below.", input),
        error, actions);
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.showModal();
    input.focus();
    if (!paste) input.select();
}

async function copyMarkdown() {
    const text = deckMarkdown();
    try {
        await navigator.clipboard.writeText(text);
        status.textContent = "Markdown copied.";
    } catch {
        showMarkdownDialog("copy", text);
    }
}

function replaceDraft(deck) {
    slides.splice(0, slides.length, ...deck);
    deletedSlide = undefined;
    undoDelete.hidden = true;
    saveDraft();
    renderSlides();
}

function resetDraft() {
    if (!window.confirm("Reset this draft to the stored Markdown? Your current draft edits will be discarded.")) return;
    replaceDraft(JSON.parse(source));
    status.textContent = "Draft reset.";
}

document.body.classList.add("portfolio-writing");
const toolbar = document.querySelector(".portfolio-toolbar");
toolbar.querySelector("a").hidden = true;
const status = element("span", { className: "portfolio-write-status" });
status.setAttribute("role", "status");
toolbar.append(status, button("Copy Markdown", copyMarkdown),
    button("Paste Markdown", () => showMarkdownDialog("paste")),
    button("Reset draft", resetDraft), button("Download Markdown", downloadMarkdown));

const editor = element("aside", { id: "portfolio-write-editor", hidden: true });
editor.setAttribute("aria-label", "Slide editor");
const closeButton = button("Close editor", closeEditor);
const fields = element("div");
editor.append(closeButton, fields);
document.body.append(editor);

let active = null;

function closeEditor() {
    if (!active) return;
    active.setAttribute("aria-expanded", "false");
    editor.hidden = true;
    fields.replaceChildren();
    active.focus({ preventScroll: true });
    active = null;
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && active && !document.querySelector(".portfolio-markdown-dialog[open]")) closeEditor();
});

function slideRow(slide, index) {
    const trigger = button("", openEditor);
    trigger.className = "portfolio-write-trigger";
    trigger.setAttribute("aria-controls", editor.id);
    trigger.setAttribute("aria-expanded", "false");
    const row = element("div", { className: "portfolio-write-row" });

    function redraw() {
        const title = slide.params.title;
        trigger.setAttribute("aria-label", "Edit slide " + (index + 1) + (title ? ": " + title : ""));
        row.classList.toggle("portfolio-write-hidden-slide", slide.params.hidden === true);
        row.replaceChildren(preview(slide), trigger);
        if (slide.params.hidden === true) {
            row.append(element("span", { className: "portfolio-write-hidden-label" }, "Hidden slide"));
        }
    }

    function refresh() {
        redraw();
        saveDraft();
    }

    function reconfigure(slideTypeControl) {
        const panel = controls(slide, index, refresh, reconfigure);
        function moveSlide(offset) {
            const destination = index + offset;
            slides.splice(index, 1);
            slides.splice(destination, 0, slide);
            renderSlides(slide);
            status.textContent = "Moved slide to position " + (destination + 1) + ".";
        }
        const moveUp = button("Move up", () => moveSlide(-1));
        moveUp.disabled = index === 0;
        const moveDown = button("Move down", () => moveSlide(1));
        moveDown.disabled = index === slides.length - 1;
        const toggleVisibility = button(slide.params.hidden === true ? "Show slide" : "Hide slide", () => {
            slide.params.hidden = slide.params.hidden !== true;
            toggleVisibility.textContent = slide.params.hidden ? "Show slide" : "Hide slide";
            refresh();
            status.textContent = slide.params.hidden ? "Slide hidden." : "Slide shown.";
        });
        panel.firstElementChild.after(element("div", { className: "portfolio-write-buttons" },
            moveUp, moveDown, toggleVisibility));
        const remove = button("Delete slide", () => {
            closeEditor();
            deletedSlide = { slide: slides.splice(index, 1)[0], index };
            undoDelete.hidden = false;
            saveDraft();
            renderSlides();
            undoDelete.focus({ preventScroll: true });
        });
        remove.className = "portfolio-write-delete";
        panel.append(remove);
        fields.replaceChildren(panel);
        if (slideTypeControl) panel.querySelector(`[data-slide-type-control="${slideTypeControl}"]`).focus({ preventScroll: true });
        refresh();
    }

    function openEditor() {
        if (active) active.setAttribute("aria-expanded", "false");
        active = trigger;
        trigger.setAttribute("aria-expanded", "true");
        reconfigure();
        editor.hidden = false;
        editor.scrollTop = 0;
        closeButton.focus({ preventScroll: true });
    }

    redraw();
    return row;
}

let deletedSlide;
const undoDelete = button("Undo delete", () => {
    const { slide, index } = deletedSlide;
    slides.splice(index, 0, slide);
    deletedSlide = undefined;
    undoDelete.hidden = true;
    saveDraft();
    renderSlides(slide);
});
undoDelete.hidden = true;
toolbar.append(undoDelete);

function addSlideControl(index) {
    const add = button("Add slide", () => {
        const slide = { type: prefix, params: { title: "New slide" }, body: "", items: [] };
        slides.splice(index, 0, slide);
        if (deletedSlide && index < deletedSlide.index) deletedSlide.index++;
        saveDraft();
        renderSlides(slide);
    });
    add.setAttribute("aria-label", "Add slide at position " + (index + 1));
    return element("div", { className: "portfolio-write-insert" }, add);
}

function renderSlides(selected) {
    closeEditor();
    const rows = slides.map(slideRow);
    const fragment = document.createDocumentFragment();
    for (const [index, row] of rows.entries()) {
        fragment.append(addSlideControl(index), row);
    }
    fragment.append(addSlideControl(rows.length));
    portfolio.replaceChildren(fragment);
    if (selected) {
        const row = rows[slides.indexOf(selected)];
        row.scrollIntoView({ block: "nearest" });
        row.querySelector(".portfolio-write-trigger").click();
    }
}

renderSlides();
