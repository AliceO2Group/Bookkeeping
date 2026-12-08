/**
 * @license
 * Copyright CERN and copyright holders of ALICE O2. This software is
 * distributed under the terms of the GNU General Public License v3 (GPL
 * Version 3), copied verbatim in the file "COPYING".
 *
 * See http://alice-o2.web.cern.ch/license for full licensing information.
 *
 * In applying this license CERN does not waive the privileges and immunities
 * granted to it by virtue of its status as an Intergovernmental Organization
 * or submit itself to any jurisdiction.
 */

const { expect } = require('chai');
const { resetDatabaseContent } = require('../../utilities/resetDatabaseContent.js');
const {
    defaultAfter,
    defaultBefore,
    expectInnerText,
    getPopoverContent,
    goToPage,
    pressElement,
} = require('../defaults.js');

const ACCOUNT_MENU = '[title="User Actions"] button';
const PRESENTATIONS_FEATURE = '#experimental-feature-presentations';
const PRESENTATIONS_CHECKBOX = `${PRESENTATIONS_FEATURE}-checkbox`;

module.exports = () => {
    let page;
    let browser;

    before(async () => {
        await resetDatabaseContent();
        [page, browser] = await defaultBefore();
        await page.setViewport({ width: 1280, height: 800 });
        // The browser keeps the choice per site, so the tests can set it once a page of Bookkeeping is open
        await goToPage(page, 'home');
    });

    after(async () => {
        await defaultAfter(page, browser);
    });

    const setPresentationsFeature = (enabled) => page.evaluate(
        (names) => localStorage.setItem('experimentalFeatures', JSON.stringify(names)),
        enabled ? ['presentations'] : [],
    );

    it('offers the Presentations page as an experimental feature that is off until the user turns it on', async () => {
        await setPresentationsFeature(false);
        await goToPage(page, 'home');
        await pressElement(page, ACCOUNT_MENU);
        await page.waitForSelector(`${PRESENTATIONS_CHECKBOX}:not(:checked)`);
        await expectInnerText(page, `${PRESENTATIONS_FEATURE} label`, 'Presentations');
        expect(await getPopoverContent(await page.$(`${PRESENTATIONS_FEATURE} .popover-trigger`))).to.equal('A page that makes a PDF '
            + 'presentation of a chosen period from Bookkeeping\'s data, with the ALICE Insights service.');

        await pressElement(page, PRESENTATIONS_CHECKBOX);
        await page.waitForSelector(`${PRESENTATIONS_CHECKBOX}:checked`);
        expect(await page.$('#experimental-features-not-saved')).to.be.null;
        await goToPage(page, 'home');
        await pressElement(page, ACCOUNT_MENU);
        await page.waitForSelector(`${PRESENTATIONS_CHECKBOX}:checked`);
    });

    it('refuses to check an experimental feature that does not exist', async () => {
        const message = await page.evaluate(async () => {
            const { experimentalFeatures } = await import('/utilities/experimentalFeatures.js');
            try {
                experimentalFeatures.isEnabled('no-such-feature');
            } catch ({ message }) {
                return message;
            }
            return null;
        });
        expect(message).to.equal('There is no experimental feature named "no-such-feature"');
    });

    it('keeps working when the browser refuses site data, and says the choice is not saved', async () => {
        const refusingPage = await browser.newPage();
        try {
            await refusingPage.setViewport({ width: 1280, height: 800 });
            // A browser that blocks cookies and site data throws on every use of localStorage
            await refusingPage.evaluateOnNewDocument(() => Object.defineProperty(window, 'localStorage', {
                get: () => {
                    throw new DOMException('Access is denied for this document.', 'SecurityError');
                },
            }));
            await goToPage(refusingPage, 'home');

            await pressElement(refusingPage, ACCOUNT_MENU);
            await pressElement(refusingPage, PRESENTATIONS_CHECKBOX);
            await expectInnerText(
                refusingPage,
                '#experimental-features-not-saved',
                'This browser does not let Bookkeeping save this choice. It lasts until the page reloads.',
            );
            await refusingPage.waitForSelector(`${PRESENTATIONS_CHECKBOX}:checked`);
        } finally {
            await refusingPage.close();
        }
    });

    it('follows a choice made in another tab', async () => {
        await setPresentationsFeature(true);
        await goToPage(page, 'home');
        await pressElement(page, ACCOUNT_MENU);
        await page.waitForSelector(`${PRESENTATIONS_CHECKBOX}:checked`);
        const otherTab = await browser.newPage();
        try {
            await otherTab.setViewport({ width: 1280, height: 800 });
            await goToPage(otherTab, 'home');
            await pressElement(otherTab, ACCOUNT_MENU);

            // A tab in the background does not draw, so each tab comes to the front before the test uses it
            await pressElement(otherTab, PRESENTATIONS_CHECKBOX);
            await page.bringToFront();
            await page.waitForSelector(`${PRESENTATIONS_CHECKBOX}:not(:checked)`);

            await otherTab.bringToFront();
            await pressElement(otherTab, PRESENTATIONS_CHECKBOX);
            await page.bringToFront();
            await page.waitForSelector(`${PRESENTATIONS_CHECKBOX}:checked`);

            // Clearing the site data of Bookkeeping turns every experimental feature off
            await otherTab.evaluate(() => localStorage.clear());
            await page.waitForSelector(`${PRESENTATIONS_CHECKBOX}:not(:checked)`);
        } finally {
            await otherTab.close();
        }
    });
};
