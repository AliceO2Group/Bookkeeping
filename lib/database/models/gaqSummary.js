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

/*
 * Stored GAQ (Global Aggregated Quality) summary, one row per run in a data pass
 *
 * - The three coverages (`badRunCoverage`, `explicitlyNotBadRunCoverage`, `mcReproducibleCoverage`) are the raw split of the run's
 * data and are not combined: `badRunCoverage` does not include the mc reproducible part. The `mcReproducibleAsNotBad` option is
 * applied when reading, so it must never be baked into the stored values
 * - Null coverages and counts mean that the summary has never been computed, or is not computable (see `notComputable`)
 * - `invalidatedAt` not null means that the summary is stale since that moment, and is to be recomputed
 * - `computedAt` is the moment of the last successful computation, null if never computed. It is needed because `updatedAt`
 * cannot tell it: `updatedAt` changes on any write to the row, including the ones that only set or clear `invalidatedAt`.
 * It allows to display when the values were calculated, and to tell how old they are (`computedAt` against `invalidatedAt`)
 * when investigating stale summaries
 *
 * A summary is invalidated (once per batch of writes, in the transaction of the write) when what it is computed from changes:
 * - QC flags of the data pass are created, deleted (one or all of the data pass) or verified for the first time (see QcFlagService)
 * - GAQ detectors of the run in the data pass are set or reset to the default ones (see GaqDetectorsService)
 * - The QC time of the run changes (see updateRun)
 *
 * Known gap: changing `bad` of a QC flag type (see QcFlagTypeService.update) does not invalidate the summaries computed from flags
 * of this type, which stay stale until invalidated by another trigger or manually. Flag types are rarely updated, and it would have to
 * invalidate the summaries of every data pass and run having flags of this type, which can be a lot of them
 */
module.exports = (sequelize) => {
    const Sequelize = require('sequelize');

    const GaqSummary = sequelize.define('GaqSummary', {
        dataPassId: {
            type: Sequelize.INTEGER,
            primaryKey: true,
        },
        runNumber: {
            type: Sequelize.INTEGER,
            primaryKey: true,
        },
        badRunCoverage: {
            type: Sequelize.FLOAT,
        },
        explicitlyNotBadRunCoverage: {
            type: Sequelize.FLOAT,
        },
        mcReproducibleCoverage: {
            type: Sequelize.FLOAT,
        },
        missingVerificationsCount: {
            type: Sequelize.INTEGER,
        },
        undefinedQualityPeriodsCount: {
            type: Sequelize.INTEGER,
        },
        notComputable: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },
        invalidatedAt: {
            type: Sequelize.DATE(3),
        },
        computedAt: {
            type: Sequelize.DATE(3),
        },
    }, {
        tableName: 'gaq_summaries',
        indexes: [
            {
                name: 'gaq_summaries_invalidated_at_idx',
                fields: ['invalidated_at'],
            },
        ],
    });

    GaqSummary.removeAttribute('id');

    GaqSummary.associate = (models) => {
        GaqSummary.belongsTo(models.Run, { foreignKey: 'runNumber', as: 'run' });
        GaqSummary.belongsTo(models.DataPass, { foreignKey: 'dataPassId', as: 'dataPass' });
    };

    return GaqSummary;
};
