export async function forceDismissOverlays(page: any) {
    await page.evaluate(() => {
        let iterations = 0;
        const interval = setInterval(() => {
            const btns = Array.from(document.querySelectorAll('button'));
            const overlayBtn = btns.find(b => {
                const txt = (b.textContent || '').toLowerCase();
                return txt.includes('continue') || txt.includes('cancel idea');
            });
            if (overlayBtn) {
                (overlayBtn as HTMLElement).click();
            } else {
                iterations++;
                if (iterations > 5) clearInterval(interval);
            }
        }, 100);
    });
}
