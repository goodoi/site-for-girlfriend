"""Playwright local: testa o capítulo pela entrada normal da aplicação."""
import json
import os
from getpass import getpass
from pathlib import Path

from playwright.sync_api import sync_playwright, expect
from folhas_escolares import verify_locked_school_pages, verify_school_pages

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / ".album-local" / "2023"
OUTPUT = ROOT / "output" / "playwright" / "2023"
SIZES = [(360,800), (390,844), (430,932), (768,1024), (1440,900), (320,750), (820,1180), (1024,768)]


def main(username, password, port=3213):
    OUTPUT.mkdir(parents=True, exist_ok=True)
    origin = f"http://127.0.0.1:{int(port)}"
    url = origin + "/album/2023"
    rows = json.loads((PACKAGE / "entradas.json").read_text(encoding="utf8"))
    photos = [row for row in rows if row["kind"] == "photo"]
    words = [row["body"] for row in rows if row["kind"] == "poem"]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.getenv("ALBUM_TEST_BROWSER", "chrome"), headless=True)
        context = browser.new_context(viewport={"width":390,"height":844}, reduced_motion="reduce")
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        verify_locked_school_pages(page, origin)
        page.goto(url)
        expect(page).to_have_url(origin+"/")
        assert "05.12.2023" not in page.locator("body").inner_text()
        assert all(body.splitlines()[0] not in page.locator("body").inner_text() for body in words)
        media = origin + "/midia/" + photos[0]["id"]
        assert context.request.get(media).status == 401
        login = page.get_by_label("Usuário", exact=True)
        expect(login).to_have_attribute("type", "text")
        expect(page.locator('input[type="email"]')).to_have_count(0)
        for width, height in SIZES:
            page.set_viewport_size({"width": width, "height": height})
            page.evaluate("document.fonts.ready")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.locator(".cover-art").evaluate("img => img.decode()")
            assert page.locator(".login-form button[type=submit]").evaluate("el => el.getBoundingClientRect().bottom <= innerHeight")
            page.screenshot(path=OUTPUT/f"entrada-{width}x{height}.png", full_page=True)
        page.set_viewport_size({"width":390,"height":844})
        login.fill(username)
        page.locator("#password").fill("credencial-invalida")
        page.get_by_role("button", name="Abrir o álbum").click()
        expect(page.get_by_text("Acesso não autorizado.", exact=False)).to_be_visible()
        expect(page.get_by_role("button", name="Abrir o álbum")).to_be_enabled()
        login.fill(username)
        page.locator("#password").fill(password)
        page.get_by_role("button", name="Abrir o álbum").click()
        expect(page).to_have_url(origin+"/album")
        verify_school_pages(page, SIZES, origin)
        page.set_viewport_size({"width":390,"height":844})
        page.get_by_role("button", name="Sumário do álbum").click()
        page.locator('a[href="/album/2023"]').click()
        expect(page).to_have_url(url)
        for w,h in SIZES:
            page.set_viewport_size({"width":w,"height":h})
            page.goto(url)
            expect(page.locator("[data-chapter='2023'] h1")).to_contain_text("começou")
            page.evaluate("document.fonts.ready")
            assert page.locator("blockquote").all_text_contents() == words
            for summary in page.locator("details summary").all():
                summary.press("Enter")
            for quote in page.locator("blockquote").all():
                expect(quote).to_be_visible()
            for row in rows:
                if row["kind"] == "note":
                    expect(page.get_by_text(row["body"], exact=True)).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if w == 390:
                page.locator("details").last.screenshot(path=OUTPUT/"tartaruguinha-390.png")
            for summary in page.locator("details summary").all():
                summary.press("Enter")
            triggers = page.get_by_role("button", name="Ampliar:", exact=False)
            expect(triggers).to_have_count(2)
            for i,photo in enumerate(photos):
                img = triggers.nth(i).locator("img")
                img.scroll_into_view_if_needed()
                img.evaluate("el => el.decode()")
                assert img.get_attribute("alt") == photo["photo_alt"]
                assert img.evaluate("el => Math.abs(el.width / el.height - el.naturalWidth / el.naturalHeight) < .02")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            boxes = [triggers.nth(i).bounding_box() for i in range(2)]
            assert all(box["width"] > 110 and box["height"] > 140 for box in boxes)
            page.evaluate("window.scrollTo(0,0)")
            page.screenshot(path=OUTPUT/f"dezembro-{w}x{h}.png",full_page=True)
            triggers.first.focus()
            before = page.evaluate("window.scrollY")
            triggers.first.press("Enter")
            dialog = page.get_by_role("dialog")
            expect(dialog).to_be_visible()
            dialog.locator("img").evaluate("el => el.decode()")
            expect(dialog.locator("img")).to_have_attribute("alt",photos[0]["photo_alt"])
            dialog.get_by_role("button", name="Próxima fotografia").click()
            expect(dialog.locator("img")).to_have_attribute("alt",photos[1]["photo_alt"])
            dialog.locator("img").evaluate("el => el.decode()")
            assert dialog.locator("img").evaluate("el => getComputedStyle(el).objectFit === 'contain'")
            page.keyboard.press("ArrowLeft")
            expect(dialog.locator("img")).to_have_attribute("alt",photos[0]["photo_alt"])
            page.keyboard.press("Escape")
            expect(dialog).not_to_be_visible()
            expect(triggers.first).to_be_focused()
            assert abs(page.evaluate("window.scrollY") - before) <= 2
            triggers.nth(1).click()
            expect(dialog.locator("img")).to_have_attribute("alt",photos[1]["photo_alt"])
            if w == 390:
                dialog.locator("img").evaluate("el => el.decode()")
                page.screenshot(path=OUTPUT/"ampliacao-390.png")
            dialog.get_by_role("button",name="Fechar fotografia").click()
            expect(dialog).not_to_be_visible()
        touch = browser.new_context(storage_state=context.storage_state(), viewport={"width":390,"height":844},
                                    has_touch=True, is_mobile=True, device_scale_factor=2)
        mobile = touch.new_page()
        mobile.goto(url)
        mobile.get_by_role("button", name="Ampliar:", exact=False).first.tap()
        mobile.get_by_role("button", name="Próxima fotografia").tap()
        expect(mobile.get_by_role("dialog").locator("img")).to_have_attribute("alt", photos[1]["photo_alt"])
        mobile.get_by_role("button", name="Fechar fotografia").tap()
        expect(mobile.get_by_role("dialog")).not_to_be_visible()
        mobile.get_by_role("navigation", name="Virar a página").get_by_role("link", name="2024").tap()
        anniversary = mobile.get_by_role("region", name="Um ano de namoro")
        thumbnail = anniversary.get_by_role("button", name="Ampliar:")
        expected_alt = thumbnail.locator("img").get_attribute("alt")
        thumbnail.tap()
        expect(mobile.get_by_role("dialog").locator("img")).to_have_attribute("alt", expected_alt)
        mobile.get_by_role("button", name="Fechar fotografia").tap()
        expect(thumbnail).to_be_focused()
        for year in ("2025", "2026"):
            turn = mobile.get_by_role("navigation", name="Virar a página")
            turn.get_by_role("link", name=year, exact=True).tap()
            expect(mobile).to_have_url(f"{origin}/album/{year}")
            chapter = mobile.locator(f'[data-chapter="{year}"]')
            thumbnails = chapter.get_by_role("button", name="Ampliar:")
            expect(thumbnails).to_have_count(10)
            thumbnails.last.tap()
            viewer = chapter.get_by_role("dialog")
            expect(viewer.get_by_text("10 / 10", exact=True)).to_be_visible()
            viewer.get_by_role("button", name="Próxima fotografia").tap()
            expect(viewer.get_by_text("1 / 10", exact=True)).to_be_visible()
            expect(viewer.locator("img")).to_have_attribute("alt", thumbnails.first.locator("img").get_attribute("alt"))
            viewer.get_by_role("button", name="Fechar fotografia").tap()
            expect(thumbnails.last).to_be_focused()
        turn.get_by_role("link", name="Pequenos detalhes").tap()
        notes = mobile.locator('[data-chapter="detalhes"] details')
        expect(notes).to_have_count(2)
        for note in notes.all():
            note.locator("summary").tap()
            expect(note.locator("p")).to_be_visible()
            note.locator("summary").tap()
            expect(note.locator("p")).to_be_hidden()
        turn.get_by_role("link", name="Trilha sonora").tap()
        music = mobile.locator('[data-chapter="trilha-sonora"]')
        music.locator("label").last.tap()
        expect(music.get_by_role("radio").last).to_be_checked()
        music.get_by_role("button", name="Próxima faixa").tap()
        expect(music.get_by_role("radio").first).to_be_checked()
        turn.get_by_role("link", name="Sonhos").tap()
        board = mobile.locator('[data-chapter="sonhos"]')
        board.get_by_role("button", name="Ampliar:").first.tap()
        expanded = board.get_by_role("dialog", name="Aquarela ampliada")
        expanded.get_by_role("button", name="Aquarela anterior").tap()
        expect(expanded.get_by_text("6 / 6", exact=True)).to_be_visible()
        expanded.get_by_role("button", name="Fechar aquarela").tap()
        expect(expanded).not_to_be_visible()
        dreams = board.locator("details")
        expect(dreams).to_have_count(4)
        for note in dreams.all():
            note.locator("summary").tap()
            expect(note.locator("p")).to_be_visible()
            note.locator("summary span").tap()
            expect(note.locator("p")).to_be_hidden()
        turn.get_by_role("link", name="Carta final").tap()
        opener = mobile.get_by_role("button", name="Abrir o envelope")
        opener.tap()
        letter = mobile.get_by_role("dialog", name="Carta final")
        expect(letter).to_be_visible()
        letter.get_by_role("button", name="Fechar o envelope").tap()
        expect(letter).not_to_be_visible()
        touch.close()
        for photo in photos:
            for suffix, key in (("", "photo_path"), ("?tamanho=pagina","preview_path")):
                response = context.request.get(origin + "/midia/" + photo["id"] + suffix)
                assert response.body() == (PACKAGE / "objetos" / photo[key]).read_bytes()
        response = context.request.get(media)
        assert response.status == 200 and response.headers["content-type"] == "image/webp"
        assert "no-store" in response.headers["cache-control"]
        page.get_by_role("navigation", name="Virar a página").get_by_text("2024").click()
        expect(page).to_have_url(origin+"/album/2024")
        page.go_back()
        expect(page).to_have_url(url)
        page.get_by_role("button", name="Sair do álbum").click()
        expect(page).to_have_url(origin+"/")
        assert context.request.get(media).status == 401
        page.goto(url)
        expect(page).to_have_url(origin+"/")
        verify_locked_school_pages(page, origin)
        assert not errors, errors
        browser.close()
    print("Prólogo e capítulos anuais verificados em oito tamanhos. Navegação, bilhetes, fotos, poemas, foco, sessão e cache conferidos.")


if __name__ == "__main__":
    main(input("Usuário: "), getpass("Senha: "))

