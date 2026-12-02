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

/**
 * @typedef GaqSummaryRecord GAQ: Global Aggregated Quality, stored summary of a run in a data pass
 *
 * Not to be confused with `GaqSummary` (see QcSummary.js), which is the mapping from run number to the summary served by the API.
 *
 * The three coverages are the raw split of the run's data by aggregated quality (bad, mc reproducible and explicitly
 * not bad), and are NOT combined: `badRunCoverage` does not include `mcReproducibleCoverage`.
 *
 * Coverages and counts are null when the summary has never been computed, or when it is not computable (see `notComputable`).
 *
 * @property {number} dataPassId
 * @property {number} runNumber
 * @property {number|null} badRunCoverage - fraction of run's data with aggregated quality bad, excluding mc reproducible
 * @property {number|null} explicitlyNotBadRunCoverage - fraction of run's data with aggregated quality explicitly not bad
 * @property {number|null} mcReproducibleCoverage - fraction of run's data with aggregated quality mc reproducible
 * @property {number|null} missingVerificationsCount - number of QC flags that are unverified and have not been discarded
 * @property {number|null} undefinedQualityPeriodsCount - number of GAQ periods with no QC flag, counted once per detector without flag
 * @property {boolean} notComputable - true if the last computation could not produce a summary, coverages and counts are then null
 * @property {number|null} invalidatedAt - null if the summary is up to date, otherwise the timestamp since which it is stale
 * @property {number|null} computedAt - timestamp of the last successful computation, null if never computed. Unlike `updatedAt`,
 * which changes on any write (including setting or clearing `invalidatedAt`), it changes only when the values are computed. It allows
 * to display when the values were calculated and to tell how old they are when investigating stale summaries
 * @property {number} createdAt
 * @property {number} updatedAt
 */
