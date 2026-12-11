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
const assert = require('assert');
const { resetDatabaseContent } = require('../../../../utilities/resetDatabaseContent.js');
const { repositories: { GaqSummaryRepository, QcFlagRepository, RunRepository } } = require('../../../../../lib/database');
const { qcFlagService } = require('../../../../../lib/server/services/qualityControlFlag/QcFlagService.js');
const { gaqDetectorService } = require('../../../../../lib/server/services/gaq/GaqDetectorsService.js');
const { updateRun } = require('../../../../../lib/server/services/run/updateRun.js');
const { runService } = require('../../../../../lib/server/services/run/RunService.js');
const { dataPassService } = require('../../../../../lib/server/services/dataPasses/DataPassService.js');

/**
 * Get unix timestamp for given time on 2024-07-16
 *
 * @param {string} timeString time string in hh:mm:ss format
 * @return {number} unix timestamp
 */
const t = (timeString) => new Date(`2024-07-16 ${timeString}`).getTime();

module.exports = () => {
    /*
     * The tests below do not depend on seeded QC flags, runs or summaries: they use runs created for this suite, and each test starts
     * with the summaries of these runs existing and up to date, so that "not invalidated" can be told from "no row at all"
     */
    const dataPassId = 3; // LHC22a_apass1
    const simulationPassId = 1;
    const detectorId = 1; // CPV
    const goodFlagTypeId = 3;

    // Run in the data pass, to which QC flags are added
    const runNumber = 778801;

    // Run in the data pass with no QC flags, used where only the run matters
    const idleRunNumber = 778802;

    const relations = { user: { roles: ['admin'], externalUserId: 456 } };
    const dataPassScope = { runNumber, dataPassIdentifier: { id: dataPassId }, detectorIdentifier: { detectorId } };
    const simulationPassScope = { runNumber, simulationPassIdentifier: { id: simulationPassId }, detectorIdentifier: { detectorId } };
    const synchronousScope = { runNumber, detectorIdentifier: { detectorId } };

    /**
     * Fetch the GAQ summary of a run in the data pass
     *
     * @param {number} runNumberToFetch the run number
     * @return {Promise<SequelizeGaqSummary|null>} the summary
     */
    const getSummary = (runNumberToFetch) => GaqSummaryRepository.findOne({ where: { dataPassId, runNumber: runNumberToFetch } });

    /**
     * Create (or reset if it exists) the summary of a run, as up to date, i.e. not invalidated
     *
     * @param {number} runNumberToReset the run number
     * @return {Promise<void>} resolves once done
     */
    const setUpToDate = async (runNumberToReset) => {
        await GaqSummaryRepository.upsert({ dataPassId, runNumber: runNumberToReset, invalidatedAt: null });
    };

    /**
     * Expect the summary of a run to be invalidated
     *
     * @param {number} runNumberToCheck the run number
     * @return {Promise<void>} resolves once checked
     */
    const expectInvalidated = async (runNumberToCheck) => {
        const summary = await getSummary(runNumberToCheck);
        expect(summary, `Expected a GAQ summary for run ${runNumberToCheck}`).to.not.be.null;
        expect(summary.invalidatedAt, `Expected GAQ summary of run ${runNumberToCheck} to be invalidated`).to.be.an.instanceOf(Date);
    };

    /**
     * Expect the summary of a run to exist and to not be invalidated
     *
     * @param {number} runNumberToCheck the run number
     * @return {Promise<void>} resolves once checked
     */
    const expectNotInvalidated = async (runNumberToCheck) => {
        const summary = await getSummary(runNumberToCheck);
        expect(summary, `Expected a GAQ summary for run ${runNumberToCheck}`).to.not.be.null;
        expect(summary.invalidatedAt, `Expected GAQ summary of run ${runNumberToCheck} to not be invalidated`).to.be.null;
    };

    /**
     * Count the number of times `GaqSummaryRepository.invalidate` is called while running an action
     *
     * @param {function(): Promise<*>} action the action to run
     * @return {Promise<number>} the number of calls
     */
    const countInvalidateCalls = async (action) => {
        const hadOwnProperty = Object.hasOwn(GaqSummaryRepository, 'invalidate');
        const original = GaqSummaryRepository.invalidate;
        let calls = 0;
        GaqSummaryRepository.invalidate = function (...args) {
            calls++;
            return original.apply(this, args);
        };
        try {
            await action();
        } finally {
            if (hadOwnProperty) {
                GaqSummaryRepository.invalidate = original;
            } else {
                delete GaqSummaryRepository.invalidate;
            }
        }
        return calls;
    };

    /**
     * Create a QC flag in the data pass
     *
     * @param {object} [flag] properties of the flag
     * @return {Promise<QcFlag>} the created flag
     */
    const createDataPassFlag = async (flag = {}) => {
        const [created] = await qcFlagService.create([{ flagTypeId: goodFlagTypeId, ...flag }], dataPassScope, relations);
        return created;
    };

    before(async () => {
        await resetDatabaseContent();

        for (const number of [runNumber, idleRunNumber]) {
            await runService.create({ runNumber: number, timeTrgStart: t('06:00:00'), timeTrgEnd: t('22:00:00') });
            const run = await RunRepository.findOne({ where: { runNumber: number } });
            await run.addDataPass(dataPassId);
            await run.addDetector(detectorId);
        }
        await (await RunRepository.findOne({ where: { runNumber } })).addSimulationPasses(simulationPassId);
    });

    after(async () => {
        await resetDatabaseContent();
    });

    beforeEach(async () => {
        await setUpToDate(runNumber);
        await setUpToDate(idleRunNumber);
    });

    describe('Invalidation on creation of QC flags', () => {
        it('should invalidate the GAQ summary of the run in the data pass, and only this one', async () => {
            await createDataPassFlag();

            await expectInvalidated(runNumber);
            await expectNotInvalidated(idleRunNumber);

            const summariesOfRun = await GaqSummaryRepository.findAll({ where: { runNumber } });
            expect(summariesOfRun.map(({ dataPassId }) => dataPassId)).to.eql([dataPassId]);
        });

        it('should invalidate the GAQ summary only once when creating many QC flags', async () => {
            let created;
            const calls = await countInvalidateCalls(async () => {
                created = await qcFlagService.create(
                    [
                        { flagTypeId: goodFlagTypeId, from: t('07:00:00'), to: t('08:00:00') },
                        { flagTypeId: goodFlagTypeId, from: t('08:00:00'), to: t('09:00:00') },
                        { flagTypeId: goodFlagTypeId, from: t('09:00:00'), to: t('10:00:00') },
                        { flagTypeId: goodFlagTypeId, from: t('10:00:00'), to: t('11:00:00') },
                        { flagTypeId: goodFlagTypeId, from: t('11:00:00'), to: t('12:00:00') },
                    ],
                    dataPassScope,
                    relations,
                );
            });

            expect(created).to.lengthOf(5);
            expect(calls).to.equal(1);
            await expectInvalidated(runNumber);
        });

        it('should invalidate the GAQ summary only once when creating many verified QC flags', async () => {
            let created;
            const calls = await countInvalidateCalls(async () => {
                created = await qcFlagService.create(
                    [
                        { flagTypeId: goodFlagTypeId, from: t('07:00:00'), to: t('08:00:00'), verify: true },
                        { flagTypeId: goodFlagTypeId, from: t('08:00:00'), to: t('09:00:00'), verify: true },
                        { flagTypeId: goodFlagTypeId, from: t('09:00:00'), to: t('10:00:00'), verify: true },
                    ],
                    dataPassScope,
                    relations,
                );
            });

            expect(created).to.lengthOf(3);
            created.forEach(({ verifications }) => expect(verifications).to.lengthOf(1));
            expect(calls).to.equal(1);
            await expectInvalidated(runNumber);
        });

        it('should not invalidate the GAQ summary when no QC flag could be created', async () => {
            const created = await qcFlagService.create(
                [{ flagTypeId: goodFlagTypeId, from: t('01:00:00'), to: t('02:00:00') }], // Before the start of the run
                dataPassScope,
                relations,
            );

            expect(created).to.lengthOf(0);
            await expectNotInvalidated(runNumber);
        });

        it('should not invalidate the GAQ summary when creating a QC flag fails because the data pass is frozen', async () => {
            await dataPassService.setFrozenState({ id: dataPassId }, true);
            try {
                await assert.rejects(() => createDataPassFlag());
            } finally {
                await dataPassService.setFrozenState({ id: dataPassId }, false);
            }

            await expectNotInvalidated(runNumber);
        });

        it('should not invalidate the GAQ summary when creating a QC flag for a simulation pass', async () => {
            const created = await qcFlagService.create([{ flagTypeId: goodFlagTypeId }], simulationPassScope, relations);

            expect(created).to.lengthOf(1);
            await expectNotInvalidated(runNumber);
        });

        it('should not invalidate the GAQ summary when creating a synchronous QC flag', async () => {
            const created = await qcFlagService.create([{ flagTypeId: goodFlagTypeId }], synchronousScope, relations);

            expect(created).to.lengthOf(1);
            await expectNotInvalidated(runNumber);
        });
    });

    describe('Invalidation on verification of QC flags', () => {
        it('should invalidate the GAQ summary when a QC flag is verified for the first time, but not for the next verifications', async () => {
            const { id: flagId } = await createDataPassFlag();
            await setUpToDate(runNumber);

            await qcFlagService.verifyFlag({ flagId }, relations);
            await expectInvalidated(runNumber);

            await setUpToDate(runNumber);
            await qcFlagService.verifyFlag({ flagId, comment: 'Verified again' }, relations);
            await expectNotInvalidated(runNumber);
        });
    });

    describe('Invalidation on deletion of QC flags', () => {
        it('should invalidate the GAQ summary when a QC flag of a data pass is deleted', async () => {
            const { id: flagId } = await createDataPassFlag();
            await setUpToDate(runNumber);

            await qcFlagService.delete(flagId);

            await expectInvalidated(runNumber);
        });

        it('should not invalidate the GAQ summary when a QC flag of a simulation pass is deleted', async () => {
            const [{ id: flagId }] = await qcFlagService.create([{ flagTypeId: goodFlagTypeId }], simulationPassScope, relations);
            await setUpToDate(runNumber);

            await qcFlagService.delete(flagId);

            await expectNotInvalidated(runNumber);
        });

        it('should invalidate the GAQ summaries of the runs having QC flags when all QC flags of a data pass are deleted', async () => {
            await createDataPassFlag();
            const { id: alreadyDeletedFlagId } = await createDataPassFlag();
            await qcFlagService.delete(alreadyDeletedFlagId);
            await setUpToDate(runNumber);

            const notDeletedFlagsCount = await QcFlagRepository.count({
                where: { deleted: false },
                include: { association: 'dataPasses', required: true, where: { id: dataPassId } },
            });
            const deletedCount = await qcFlagService.deleteAllForDataPass(dataPassId);

            // Flags which were already deleted are neither counted, nor deleted again
            expect(deletedCount).to.equal(notDeletedFlagsCount);
            await expectInvalidated(runNumber);
            await expectNotInvalidated(idleRunNumber); // The run has no QC flag
        });
    });

    describe('Invalidation on change of GAQ detectors', () => {
        it('should invalidate the GAQ summary when GAQ detectors are explicitly set for a data pass and run', async () => {
            await gaqDetectorService.setGaqDetectors(dataPassId, [idleRunNumber], [detectorId]);

            await expectInvalidated(idleRunNumber);
            await expectNotInvalidated(runNumber);
        });

        it('should invalidate the GAQ summary when default GAQ detectors are used for a data pass and run', async () => {
            await gaqDetectorService.useDefaultGaqDetectors(dataPassId, [idleRunNumber]);

            await expectInvalidated(idleRunNumber);
            await expectNotInvalidated(runNumber);
        });
    });

    describe('Invalidation on change of QC time of runs', () => {
        it('should invalidate the GAQ summaries of the run when its QC time changes', async () => {
            await updateRun({ runNumber: idleRunNumber }, { runPatch: { timeTrgStart: new Date(t('07:00:00')) } });

            await expectInvalidated(idleRunNumber);
            await expectNotInvalidated(runNumber);
        });

        it('should not invalidate the GAQ summary when the patch does not touch QC time source fields', async () => {
            await updateRun({ runNumber: idleRunNumber }, { runPatch: { definition: 'PHYSICS' } });

            await expectNotInvalidated(idleRunNumber);
        });

        it('should not invalidate the GAQ summary when a QC time source field is patched but the QC time does not change', async () => {
            // The run has a time_trg_start, hence its qc_time_start is time_trg_start whatever time_o2_start is
            await updateRun({ runNumber: idleRunNumber }, { runPatch: { timeO2Start: new Date(t('05:00:00')) } });

            await expectNotInvalidated(idleRunNumber);
        });
    });

    describe('GaqSummaryRepository.invalidateMany', () => {
        /**
         * Run an action while recording the calls to `bulkCreate` and `upsert`, which are the ways to write GAQ summaries
         *
         * @param {function(): Promise<*>} action the action to run
         * @return {Promise<{ bulkCreateCalls: Array[], upsertCalls: number }>} the recorded calls
         */
        const recordWrites = async (action) => {
            const { model } = GaqSummaryRepository;
            const originalBulkCreate = model.bulkCreate;
            const originalUpsert = model.upsert;
            const bulkCreateCalls = [];
            let upsertCalls = 0;
            model.bulkCreate = function (...args) {
                bulkCreateCalls.push(args);
                return originalBulkCreate.apply(this, args);
            };
            model.upsert = function (...args) {
                upsertCalls++;
                return originalUpsert.apply(this, args);
            };
            try {
                await action();
            } finally {
                model.bulkCreate = originalBulkCreate;
                model.upsert = originalUpsert;
            }
            return { bulkCreateCalls, upsertCalls };
        };

        it('should invalidate existing summaries and create missing ones', async () => {
            await GaqSummaryRepository.removeAll({ where: { dataPassId, runNumber: idleRunNumber } });
            expect(await getSummary(idleRunNumber)).to.be.null;

            await GaqSummaryRepository.invalidateMany([
                { dataPassId, runNumber },
                { dataPassId, runNumber: idleRunNumber },
            ]);

            await expectInvalidated(runNumber);
            await expectInvalidated(idleRunNumber);
        });

        it('should invalidate all summaries with the same timestamp, and keep the other values of existing summaries', async () => {
            await GaqSummaryRepository.updateAll({ badRunCoverage: 0.25, notComputable: false }, { where: { dataPassId, runNumber } });

            await GaqSummaryRepository.invalidateMany([
                { dataPassId, runNumber },
                { dataPassId, runNumber: idleRunNumber },
            ]);

            const summary = await getSummary(runNumber);
            const idleSummary = await getSummary(idleRunNumber);
            expect(summary.invalidatedAt.getTime()).to.equal(idleSummary.invalidatedAt.getTime());
            expect(summary.badRunCoverage).to.equal(0.25);
        });

        it('should write all summaries with only one statement, in a deterministic order, ignoring duplicates', async () => {
            const { bulkCreateCalls, upsertCalls } = await recordWrites(() => GaqSummaryRepository.invalidateMany([
                { dataPassId, runNumber: idleRunNumber },
                { dataPassId, runNumber },
                { dataPassId, runNumber: idleRunNumber },
            ]));

            expect(upsertCalls).to.equal(0);
            expect(bulkCreateCalls).to.lengthOf(1);

            const [[rows, options]] = bulkCreateCalls;
            expect(rows.map(({ dataPassId, runNumber }) => ({ dataPassId, runNumber }))).to.eql([
                { dataPassId, runNumber },
                { dataPassId, runNumber: idleRunNumber },
            ]);
            expect(options.updateOnDuplicate).to.include('invalidatedAt');

            await expectInvalidated(runNumber);
            await expectInvalidated(idleRunNumber);
        });

        it('should do nothing when there is nothing to invalidate', async () => {
            const { bulkCreateCalls, upsertCalls } = await recordWrites(() => GaqSummaryRepository.invalidateMany([]));

            expect(bulkCreateCalls).to.lengthOf(0);
            expect(upsertCalls).to.equal(0);
            await expectNotInvalidated(runNumber);
            await expectNotInvalidated(idleRunNumber);
        });
    });
};
