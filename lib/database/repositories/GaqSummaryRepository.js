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

const {
    models: {
        GaqSummary,
    },
} = require('..');
const Repository = require('./Repository');

/**
 * GaqSummary repository
 */
class GaqSummaryRepository extends Repository {
    /**
     * Creates a new `GaqSummaryRepository` instance.
     */
    constructor() {
        super(GaqSummary);
    }

    /**
     * Mark the summary for a given (dataPassId, runNumber) as invalidated, creating the row if it does not yet exist
     *
     * @param {number} dataPassId data pass id
     * @param {number} runNumber run number
     * @return {Promise<void>} resolves once the summary is invalidated
     */
    async invalidate(dataPassId, runNumber) {
        await this.upsert({ dataPassId, runNumber, invalidatedAt: new Date() });
    }

    /**
     * Mark a list of summaries as invalidated, creating the rows which do not yet exist, with one statement
     *
     * Pairs are deduplicated and sorted, so that the rows are always locked in the same order: concurrent transactions invalidating
     * overlapping sets of summaries then wait for each other instead of deadlocking
     *
     * @param {{ dataPassId: number, runNumber: number }[]} pairs the (dataPassId, runNumber) pairs to invalidate
     * @return {Promise<void>} resolves once all summaries are invalidated
     */
    async invalidateMany(pairs) {
        const invalidatedAt = new Date();

        const pairsByKey = new Map(pairs.map(({ dataPassId, runNumber }) => [`${dataPassId}-${runNumber}`, { dataPassId, runNumber }]));
        const uniquePairs = [...pairsByKey.values()].sort((a, b) => a.dataPassId - b.dataPassId || a.runNumber - b.runNumber);

        if (uniquePairs.length === 0) {
            return;
        }

        await this.insertAll(
            uniquePairs.map(({ dataPassId, runNumber }) => ({ dataPassId, runNumber, invalidatedAt })),
            { updateOnDuplicate: ['invalidatedAt'] },
        );
    }
}

module.exports = new GaqSummaryRepository();
