"""Verificações das duas folhas acrescentadas ao percurso de leitura."""
import json
from pathlib import Path
from urllib.parse import urlencode

from playwright.sync_api import expect

ROOT = Path(__file__).resolve().parents[1]

def verify_locked_school_pages(page, origin):
    page.goto(origin + "/album/carta")
    expect(page).to_have_url(origin + "/")
    expect(page.locator("#carta")).to_have_count(0)
    for section in ("prologo", "2024", "2025", "2026", "detalhes", "trilha-sonora", "sonhos"):
        rows = json.loads((ROOT / ".album-local" / section / "entradas.json").read_text(encoding="utf8"))
        page.goto(f"{origin}/album/{section}")
        expect(page).to_have_url(origin + "/")
        for row in rows:
            if row["body"]:
                assert row["body"].splitlines()[0] not in page.locator("body").inner_text()
            if row["track_url"]:
                assert row["track_url"] not in page.content()
            if row["photo_path"]:
                for suffix in ("", "?tamanho=pagina"):
                    response = page.request.get(f"{origin}/midia/{row['id']}{suffix}")
                    assert response.status == 401 and "no-store" in response.headers["cache-control"]


def verify_opening(context, origin, output):
    preview = context.new_page()
    try:
        for width, height in [(390, 844), (1440, 900)]:
            preview.set_viewport_size({"width": width, "height": height})
            preview.emulate_media(reduced_motion="reduce")
            preview.goto(origin + "/album")
            intro = preview.locator('[data-chapter="intro"]')
            cover = intro.locator(':scope > div[aria-hidden="true"]')
            expect(cover).to_be_hidden()
            preview.evaluate("document.fonts.ready")
            intro.locator("img").evaluate("img => img.decode()")
            # Congela apenas as animações desta aba, sem depender da velocidade da máquina.
            preview.add_style_tag(content="*, *::before, *::after { animation-play-state: paused !important; }")
            preview.emulate_media(reduced_motion="no-preference")
            expect(cover).to_be_visible()
            expect(intro).to_have_attribute("data-ready", "true")
            page_box = preview.locator("main").bounding_box()
            for portion in (0, .4, .6, 1):
                intro.evaluate("""(book, portion) => {
                    const animations = book.getAnimations({ subtree: true });
                    for (const animation of animations) {
                        if (!(animation instanceof CSSAnimation)) continue;
                        const { delay, duration } = animation.effect.getTiming();
                        animation.currentTime = delay + portion * duration;
                    }
                }""", portion)
                assert preview.evaluate("document.documentElement.scrollWidth <= innerWidth")
                assert preview.locator("main").bounding_box() == page_box
                if portion == 0:
                    initial_width = cover.bounding_box()["width"]
                if portion == .4:
                    assert cover.bounding_box()["width"] < initial_width * .95
                    preview.screenshot(path=output / f"abertura-{width}.png")
            preview.get_by_role("link", name="Ler o prólogo").click()
            expect(preview).to_have_url(origin + "/album/prologo")
            leaf = preview.locator("main > span[aria-hidden=true]")
            expect(leaf).to_be_visible()
            # No meio da virada a extremidade do papel deve estar curvada.
            assert leaf.evaluate("""el => {
                const animations = el.getAnimations({subtree: true});
                for (const anim of animations) {
                    anim.currentTime = anim.effect.getTiming().duration / 2;
                }
                const edge = el.querySelector("span:empty");
                return edge && new DOMMatrix(getComputedStyle(edge).transform).m13 !== 0;
            }""")
            # Mesmo com a folha parada sobre a página, a navegação continua disponível.
            preview.get_by_role("navigation", name="Virar a página").get_by_role(
                "link", name="Dezembro de 2023"
            ).click()
            expect(preview).to_have_url(origin + "/album/2023")
            expect(leaf).to_be_visible()
            preview.emulate_media(reduced_motion="reduce")
            expect(leaf).to_be_hidden()
    finally:
        preview.close()


def verify_intro(page, sizes, origin):
    output = ROOT / "output/playwright/introducao"
    output.mkdir(parents=True, exist_ok=True)
    intro = page.locator('[data-chapter="intro"]')
    expect(intro.get_by_role("heading", level=1)).to_have_text("Nosso Pequeno Universo")
    expect(intro.get_by_text("Três anos de nós")).to_be_visible()
    for width, height in sizes:
        page.set_viewport_size({"width": width, "height": height})
        page.evaluate("document.fonts.ready")
        intro.locator("img").evaluate("img => img.decode()")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        expect(intro.get_by_role("link", name="Ler o prólogo")).to_be_visible()
        if width >= 950:
            expect(page.locator("#sumario [aria-current]")).to_have_attribute("href", "/album")
        page.screenshot(path=output / f"{width}.png", full_page=True)

    verify_opening(page.context, origin, output)

    # O aniversário começa à meia-noite em São Paulo, mesmo em outro fuso.
    clock_page = page.context.new_page()
    try:
        clock_page.clock.set_fixed_time("2026-12-05T02:59:59Z")
        clock_page.goto(origin + "/album")
        expect(clock_page.get_by_text("1.095 dias juntos")).to_be_visible()
        clock_page.clock.set_fixed_time("2026-12-05T03:00:00Z")
        clock_page.reload()
        expect(clock_page.get_by_text("1.096 dias juntos")).to_be_visible()
    finally:
        clock_page.close()
    page.set_viewport_size({"width": 390, "height": 844})


def verify_school_pages(page, sizes, origin):
    verify_intro(page, sizes, origin)
    turn = page.get_by_role("navigation", name="Virar a página")
    page.get_by_role("link", name="Ler o prólogo").click()
    expect(page).to_have_url(origin + "/album/prologo")
    for section in ("prologo", "2024"):
        url = origin + "/album/" + section
        package = ROOT / ".album-local" / section
        rows = json.loads((package / "entradas.json").read_text(encoding="utf8"))
        photos = [row for row in rows if row["photo_path"]]
        poems = [row["body"] for row in rows if row["kind"] == "poem"]
        output = ROOT / "output/playwright" / section
        output.mkdir(parents=True, exist_ok=True)
        expect(page).to_have_url(url)
        for width, height in sizes:
            page.set_viewport_size({"width": width, "height": height})
            page.goto(url)
            leaf = page.locator(f'[data-chapter="{section}"]')
            expect(leaf).to_be_visible()
            page.evaluate("document.fonts.ready")
            for summary in leaf.locator("summary").all():
                summary.click()
            assert leaf.locator("figure blockquote").all_text_contents() == poems
            for row in rows:
                if row["body"] and row["kind"] != "poem":
                    expect(leaf.get_by_text(row["body"], exact=row["kind"] != "quote")).to_be_visible()
            expect(leaf.get_by_role("button", name="Ampliar:")).to_have_count(len(photos))
            for img in leaf.locator("img").all():
                img.scroll_into_view_if_needed()
                img.evaluate("el => el.decode()")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if section == "2024":
                anniversary = leaf.get_by_role("region", name="Um ano de namoro")
                expect(anniversary.locator("time")).to_have_attribute("datetime", "2024-12-05")
                expect(anniversary.locator('button img')).to_have_attribute("alt", photos[-1]["photo_alt"])
                for idx, photo in enumerate(photos):
                    frame = leaf.locator('button img').nth(idx)
                    expect(frame).to_have_attribute("alt", photo["photo_alt"])
                    expect(frame).to_have_js_property("src", f"{origin}/midia/{photo['id']}?tamanho=pagina")
                    assert frame.evaluate("el => Math.abs(el.width/el.height - el.naturalWidth/el.naturalHeight) < .02")
                    if width == sizes[0][0]:
                        preview = page.request.get(frame.evaluate("el => el.src"))
                        assert preview.body() == (package / "objetos" / photo["preview_path"]).read_bytes()
                        assert "no-store" in preview.headers["cache-control"]
                full = anniversary.locator('button img').bounding_box()
                assert all(full["width"]*full["height"] > img.evaluate("el => el.width*el.height")
                           for img in leaf.locator('button img').all()[:3])
            for summary in leaf.locator("details summary").all():
                summary.click()
            page.evaluate("scrollTo(0,0)")
            page.screenshot(path=output/f"{section}-{width}x{height}.png", full_page=True)
        if section == "prologo":
            turn.get_by_role("link", name="Dezembro de 2023").click()
            expect(page).to_have_url(origin+"/album/2023")
            turn.get_by_role("link", name="2024").click()
        else:
            triggers = page.get_by_role("button", name="Ampliar:")
            triggers.first.focus()
            triggers.first.press("Enter")
            dialog = page.get_by_role("dialog")
            for photo in photos:
                image = dialog.locator("img")
                expect(image).to_have_attribute("alt", photo["photo_alt"])
                image.evaluate("el => el.decode()")
                response = page.request.get(origin + "/midia/" + photo["id"])
                assert response.body() == (package / "objetos" / photo["photo_path"]).read_bytes()
                assert "no-store" in response.headers["cache-control"]
                page.keyboard.press("ArrowRight")
            expect(dialog.locator("img")).to_have_attribute("alt", photos[0]["photo_alt"])
            page.keyboard.press("Escape")
            expect(triggers.first).to_be_focused()
            verify_year_collages(page, sizes, origin)
            turn.get_by_role("link", name="Dezembro de 2023").click()
            turn.get_by_role("link", name="Prólogo").click()
            turn.get_by_role("link", name="Introdução").click()
    expect(page).to_have_url(origin+"/album")


def verify_year_collages(page, sizes, origin):
    turn = page.get_by_role("navigation", name="Virar a página")
    for year in ("2025", "2026"):
        turn.get_by_role("link", name=year, exact=True).click()
        expect(page).to_have_url(f"{origin}/album/{year}")
        package = ROOT / ".album-local" / year
        rows = json.loads((package / "entradas.json").read_text(encoding="utf8"))
        photos = [r for r in rows if r["photo_path"]]
        assert len({r["id"] for r in photos}) == len(photos) == 10, f"Inventário fotográfico incompleto em {year}"
        output = ROOT / "output/playwright" / year
        output.mkdir(parents=True, exist_ok=True)
        chapter = page.locator(f'[data-chapter="{year}"]')
        for width, height in sizes:
            page.set_viewport_size({"width": width, "height": height})
            page.evaluate("document.fonts.ready")
            expect(page.locator('a[href="/album/memorias"],a[href="/album/dicionario"]')).to_have_count(0)
            images = chapter.locator("button img")
            expect(images).to_have_count(len(photos))
            for img, photo in zip(images.all(), photos, strict=True):
                img.scroll_into_view_if_needed()
                img.evaluate("el => el.decode()")
                expect(img).to_have_attribute("alt", photo["photo_alt"])
                expect(img).to_have_js_property("src", f"{origin}/midia/{photo['id']}?tamanho=pagina")
                assert img.evaluate("el => Math.abs(el.width/el.height - el.naturalWidth/el.naturalHeight) < .02")
            for summary in chapter.locator("summary").all():
                summary.press("Enter")
            for row in rows:
                if row["body"] and row["kind"] != "poem":
                    expect(chapter.get_by_text(row["body"], exact=True)).to_be_visible()
            assert chapter.locator("figure blockquote").all_text_contents() == [r["body"] for r in rows if r["kind"] == "poem"]
            for quote in chapter.locator("figure blockquote").all():
                expect(quote).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            for summary in chapter.locator("details summary").all():
                summary.press("Enter")
            page.evaluate("scrollTo(0,0)")
            page.screenshot(path=output/f"{year}-{width}x{height}.png", full_page=True)
        triggers = chapter.get_by_role("button", name="Ampliar:")
        triggers.first.press("Enter")
        dialog = page.get_by_role("dialog")
        for photo in photos:
            img = dialog.locator("img")
            expect(img).to_have_attribute("alt", photo["photo_alt"])
            img.evaluate("el => el.decode()")
            for suffix,key in (("", "photo_path"), ("?tamanho=pagina","preview_path")):
                response = page.request.get(f"{origin}/midia/{photo['id']}{suffix}")
                assert response.body() == (package/"objetos"/photo[key]).read_bytes()
                assert "no-store" in response.headers["cache-control"]
            page.keyboard.press("ArrowRight")
        page.keyboard.press("Escape")
        expect(triggers.first).to_be_focused()
    turn.get_by_role("link", name="Pequenos detalhes").click()
    verify_little_details(page, sizes, origin)
    turn.get_by_role("link", name="Trilha sonora").click()
    expect(page).to_have_url(origin+"/album/trilha-sonora")
    verify_soundtrack(page, sizes)
    turn.get_by_role("link", name="Sonhos").click()
    expect(page).to_have_url(origin+"/album/sonhos")
    verify_dream_board(page, sizes, origin)
    turn.get_by_role("link", name="Carta final").click()
    expect(page).to_have_url(origin+"/album/carta")
    verify_letter(page, sizes)
    turn.get_by_role("link", name="Sonhos").click()
    expect(page).to_have_url(origin+"/album/sonhos")
    turn.get_by_role("link", name="Trilha sonora").click()
    expect(page).to_have_url(origin+"/album/trilha-sonora")
    for slug in ("memorias", "dicionario"):
        page.goto(f"{origin}/album/{slug}")
        expect(page.get_by_role("heading", name="404", exact=True)).to_be_visible()
    page.goto(origin+"/album/trilha-sonora")
    turn.get_by_role("link", name="Pequenos detalhes").click()
    expect(page).to_have_url(origin+"/album/detalhes")
    turn.get_by_role("link", name="2026").click()
    turn.get_by_role("link", name="2025").click()
    turn.get_by_role("link", name="2024").click()


def verify_letter(page, sizes):
    leaf = page.locator('[data-chapter="carta"]')
    trigger = leaf.get_by_role("button", name="Abrir o envelope")
    letter = leaf.get_by_role("dialog", name="Carta final")
    output = ROOT / "output/playwright/carta"
    output.mkdir(parents=True, exist_ok=True)
    package = ROOT / ".album-local/carta/entradas.json"
    rows = json.loads(package.read_text(encoding="utf8")) if package.exists() else []
    page.evaluate("document.fonts.ready")
    stamps = leaf.locator("dialog time")
    expect(stamps).to_have_count(2)
    dates = stamps.evaluate_all("items => items.flatMap(el => [el.dateTime, el.textContent])")
    scripts = list((ROOT / ".next/static").rglob("*.js"))
    assert scripts, "Gere o build antes de conferir o conteúdo público"
    for script in scripts:
        code = script.read_text(encoding="utf8")
        assert not any(stamp in code for stamp in dates), f"Data privada em {script.name}"
    for img in trigger.locator("img").all():
        img.evaluate("img => img.decode()")
    for width, height in sizes:
        page.set_viewport_size({"width": width, "height": height})
        page.evaluate("scrollTo(0,0)")
        expect(letter).not_to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.screenshot(path=output / f"{width}.png", full_page=True)
        trigger.press("Enter")
        expect(letter).to_be_visible()
        close = letter.get_by_role("button", name="Fechar o envelope")
        expect(close).to_be_focused()
        expect(letter.locator(".blank-page")).to_have_count(0)
        if rows:
            assert letter.locator("p").all_text_contents() == [row["body"] for row in rows]
        else:
            letter.locator("img").evaluate("img => img.decode()")
        assert letter.evaluate("el => el.scrollWidth <= el.clientWidth")
        page.screenshot(path=output / f"aberta-{width}.png")
        page.keyboard.press("Escape")
        expect(letter).not_to_be_visible()
        expect(trigger).to_be_focused()
        trigger.click()
        close.click()
        expect(letter).not_to_be_visible()
    page.emulate_media(reduced_motion="no-preference")
    trigger.click()
    expect(letter).to_be_visible()
    leaf.evaluate("el => Promise.all(el.getAnimations({subtree:true}).map(a => a.finished))")
    expect(letter).to_have_css("opacity", "1")
    page.keyboard.press("Escape")
    page.emulate_media(reduced_motion="reduce")


def verify_dream_board(page, sizes, origin):
    board = page.locator('[data-chapter="sonhos"]')
    package = ROOT / ".album-local/sonhos/entradas.json"
    *paintings, poem = json.loads(package.read_text(encoding="utf8"))
    dreams = [row for row in paintings if row["kind"] != "destination"]
    assert [dream["kind"] for dream in dreams] == ["apartment", "farm", "booties", "studio"]
    assert len({row["photo_path"] for row in paintings}) == len(paintings) == 6
    expect(board.locator("h2")).to_have_count(2)
    for destination in (row for row in paintings if row["kind"] == "destination"):
        expect(board.locator("h2").filter(has_text=destination["title"])).to_contain_text(destination["body"])
    output = ROOT / "output/playwright/sonhos"
    output.mkdir(parents=True, exist_ok=True)
    expect(board.locator("details")).to_have_count(4)
    assert board.locator("blockquote").text_content() == poem["body"]
    page.evaluate("document.fonts.ready")
    for art in board.locator("img").all():
        art.scroll_into_view_if_needed()
        art.evaluate("img => img.decode()")
    triggers = board.get_by_role("button", name="Ampliar:")
    expect(triggers).to_have_count(6)
    triggers.first.click()
    viewer = board.get_by_role("dialog", name="Aquarela ampliada")
    for i, painting in enumerate(paintings):
        expect(viewer.get_by_text(f"{i+1} / 6", exact=True)).to_be_visible()
        expect(viewer.locator("img")).to_have_attribute("alt", painting["photo_alt"])
        viewer.locator("img").evaluate("img => img.decode()")
        for size, key in (("", "photo_path"), ("?tamanho=pagina", "preview_path")):
            response = page.request.get(f"{origin}/midia/{painting['id']}{size}")
            assert response.status == 200 and "no-store" in response.headers["cache-control"]
            assert response.body() == (package.parent / "objetos" / painting[key]).read_bytes()
        page.keyboard.press("ArrowRight")
    expect(viewer.get_by_text("1 / 6", exact=True)).to_be_visible()
    page.keyboard.press("Escape")
    expect(triggers.first).to_be_focused()
    for width, height in sizes:
        page.set_viewport_size({"width": width, "height": height})
        page.evaluate("scrollTo(0,0)")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.screenshot(path=output / f"{width}.png", full_page=True)
        for note, dream in zip(board.locator("details").all(), dreams):
            title = note.locator("summary")
            expect(title).to_have_text(dream["title"])
            expect(note.locator("p")).to_be_hidden()
            title.press("Enter")
            expect(note.locator("p")).to_be_visible()
            expect(note.locator("p")).to_have_text(dream["body"])
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if width in (390, 1440):
            page.screenshot(path=output / f"abertos-{width}.png", full_page=True)
        for note in board.locator("details").all():
            note.locator("summary").press("Space")
            expect(note.locator("p")).to_be_hidden()


def verify_soundtrack(page, sizes):
    leaf = page.locator('[data-chapter="trilha-sonora"]')
    package = ROOT / ".album-local/trilha-sonora/entradas.json"
    tracks = json.loads(package.read_text(encoding="utf8"))
    output = ROOT / "output/playwright/trilha-sonora"
    output.mkdir(parents=True, exist_ok=True)
    vinyl = leaf.get_by_role("button", name="Próxima faixa")
    radios = leaf.get_by_role("radio")
    expect(radios).to_have_count(4)
    expect(leaf.locator("audio, video, iframe")).to_have_count(0)
    page.evaluate("document.fonts.ready")
    leaf.locator("img").evaluate("img => img.decode()")
    for width, height in sizes:
        page.set_viewport_size({"width": width, "height": height})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert leaf.locator("label").evaluate_all("labels => labels.every(el => el.offsetHeight >= 44)")
        page.screenshot(path=output / f"{width}.png", full_page=True)
    grooves = vinyl.locator("span").first
    assert grooves.evaluate("el => parseFloat(getComputedStyle(el).transitionDuration)") <= .000001
    vinyl.click()
    expect(radios.nth(1)).to_be_checked()
    page.keyboard.press("Tab")
    expect(radios.nth(1)).to_be_focused()
    page.keyboard.press("ArrowLeft")
    expect(radios.first).to_be_checked()

    # Intercepta cada nova aba antes de qualquer envio ao YouTube.
    pattern = "https://www.youtube.com/**"
    def offline(route):
        route.fulfill(status=200, content_type="text/plain", body="OK")
    page.context.route(pattern, offline)
    try:
        for i, row in enumerate(tracks):
            if i:
                page.keyboard.press("ArrowRight")
            expect(radios.nth(i)).to_be_checked()
            expect(vinyl.locator("strong")).to_have_text(f"{i+1:02}")
            query = urlencode({"search_query": row["title"] + " " + row["body"]})
            target = row["track_url"] or "https://www.youtube.com/results?" + query
            action = "Ouvir" if row["track_url"] else "Buscar"
            link = leaf.get_by_role("link", name=f"{action} {row['title']} de {row['body']}")
            expect(link).to_have_attribute("rel", "noopener noreferrer")
            with page.context.expect_page() as opened:
                link.click()
            tab = opened.value
            expect(tab).to_have_url(target)
            assert tab.evaluate("!window.opener && !document.referrer")
            tab.close()
            radios.nth(i).focus()
    finally:
        page.context.unroute(pattern, offline)
    vinyl.press("Enter")
    expect(radios.first).to_be_checked()


def verify_little_details(page, sizes, origin):
    expect(page).to_have_url(origin + "/album/detalhes")
    leaf = page.locator('[data-chapter="detalhes"]')
    output = ROOT / "output/playwright/detalhes"
    output.mkdir(parents=True, exist_ok=True)
    package = ROOT / ".album-local/detalhes/entradas.json"
    rows = json.loads(package.read_text(encoding="utf8"))
    poems = [row["body"] for row in rows if row["kind"] == "poem"]
    notes = [row for row in rows if row["kind"] == "note"]
    assert len(poems) == 3 and len(notes) == 2
    expect(leaf.locator("blockquote")).to_have_count(3)
    assert leaf.locator("blockquote").all_text_contents() == poems
    page.evaluate("document.fonts.ready")
    leaf.locator("img").evaluate("img => img.decode()")
    for width, height in sizes:
        page.set_viewport_size({"width": width, "height": height})
        for row in notes:
            summary = leaf.locator("summary").filter(has_text=row["title"])
            body = leaf.get_by_text(row["body"], exact=True)
            expect(body).to_be_hidden()
            summary.press("Enter")
            expect(body).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.evaluate("scrollTo(0,0)")
        page.screenshot(path=output / f"detalhes-{width}x{height}.png", full_page=True)
        for summary in leaf.locator("summary").all():
            summary.click()
