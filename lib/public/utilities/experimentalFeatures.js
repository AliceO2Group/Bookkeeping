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

import { Observable } from '/js/src/index.js';
import sessionService from '/js/src/sessionService.js';

/**
 * The experimental features a user can turn on under Experimental features in the account menu, by name. Each one is
 * off until the user turns it on. The browser keeps the choice of the person signed in, and when someone else signs in
 * on that browser, every experimental feature is off again.
 *
 * To offer an experiment, add an entry here, and check `experimentalFeatures.isEnabled('<name>')` while the page is
 * drawn, so that the check follows the checkbox. An element needs one check, in the view that draws it. A page needs
 * two: its entry in the navigation, and `_leavePageOfExperimentThatIsOff` in `Model.js`.
 *
 * To end an experiment, remove its entry, every check of its name, the tests that turn it on and off, and the note in
 * the docs that calls it an experimental feature. The feature then stays on for everyone. To drop the feature, remove
 * its code too. Checking a name that has no entry here throws, so a test that reaches a check left behind fails. When
 * Bookkeeping loads, it drops the names of ended experiments from the stored choice. Never give a new experiment the
 * name of an ended one, because a browser that was not used in between still holds the old choice.
 */
const EXPERIMENTAL_FEATURES = Object.freeze({
    presentations: {
        title: 'Presentations',
        description: 'A page that makes a PDF presentation of a chosen period from Bookkeeping\'s data, with the ALICE Insights service.',
    },
});

/**
 * The key under which the browser keeps the choice: the person who made it and the names of the features they turned on
 */
const STORAGE_KEY = 'experimentalFeatures';

/**
 * Returns the id of the person signed in
 * @return {number} the person id
 */
const signedInPersonId = () => Number(sessionService.get().personid);

/**
 * Keeps the choice of the person signed in, in the browser
 * @param {Set<string>} names the names of the features they turned on
 * @return {void}
 * @throws {Error} when the browser does not let Bookkeeping keep site data
 */
const storeChoice = (names) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ personId: signedInPersonId(), names: [...names] }));
};

/**
 * Reads the names of the experimental features the person signed in turned on in this browser. A choice made by someone
 * else is removed, and the names of ended experiments are dropped from it.
 * @return {Set<string>} the names, or none when the browser does not let Bookkeeping keep site data
 */
const readChoice = () => {
    try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (stored === null) {
            return new Set();
        }
        if (stored.personId !== signedInPersonId()) {
            localStorage.removeItem(STORAGE_KEY);
            return new Set();
        }
        const names = new Set(stored.names.filter((name) => Object.hasOwn(EXPERIMENTAL_FEATURES, name)));
        if (names.size !== stored.names.length) {
            storeChoice(names);
        }
        return names;
    } catch {
        return new Set();
    }
};

/**
 * The experimental features, and which of them the user turned on in this browser
 */
class ExperimentalFeatures extends Observable {
    /**
     * Constructor
     */
    constructor() {
        super();

        /**
         * The names of the features the user turned on, read at the first check, once the person signed in is known
         * @type {Set<string>|null}
         * @private
         */
        this._enabled = null;

        /**
         * False when the browser refused to keep the last choice of the user
         * @type {boolean}
         * @private
         */
        this._isChoiceSaved = true;

        // The browser reports a choice changed in another tab, and gives no key when the user clears Bookkeeping's site data
        window.addEventListener('storage', ({ key }) => {
            if (key === STORAGE_KEY || key === null) {
                this._enabled = readChoice();
                this.notify();
            }
        });
    }

    /**
     * The names of the features the user turned on, read from the browser at the first call
     * @return {Set<string>} the names
     * @private
     */
    get _enabledNames() {
        this._enabled ??= readChoice();
        return this._enabled;
    }

    /**
     * Every experimental feature, in the order of the list above
     * @return {{name: string, title: string, description: string, enabled: boolean}[]} the features
     */
    get all() {
        return Object.entries(EXPERIMENTAL_FEATURES)
            .map(([name, { title, description }]) => ({ name, title, description, enabled: this._enabledNames.has(name) }));
    }

    /**
     * States whether the browser kept the last choice of the user, so that it lasts after a reload
     * @return {boolean} false when the browser does not let Bookkeeping keep site data
     */
    get isChoiceSaved() {
        return this._isChoiceSaved;
    }

    /**
     * States whether the user turned on the given experimental feature
     * @param {string} name the name of the feature in the list above
     * @return {boolean} true if the feature is on
     */
    isEnabled(name) {
        if (!Object.hasOwn(EXPERIMENTAL_FEATURES, name)) {
            throw new Error(`There is no experimental feature named "${name}"`);
        }
        return this._enabledNames.has(name);
    }

    /**
     * Turns the given experimental feature on or off, and keeps the choice in the browser if the browser allows it
     * @param {string} name the name of the feature in the list above
     * @param {boolean} enabled true to turn the feature on
     * @return {void}
     */
    setEnabled(name, enabled) {
        if (enabled) {
            this._enabledNames.add(name);
        } else {
            this._enabledNames.delete(name);
        }
        try {
            storeChoice(this._enabledNames);
            this._isChoiceSaved = true;
        } catch {
            // The browser does not let Bookkeeping keep site data, so the choice lasts until the page reloads
            this._isChoiceSaved = false;
        }
        this.notify();
    }
}

export const experimentalFeatures = new ExperimentalFeatures();
