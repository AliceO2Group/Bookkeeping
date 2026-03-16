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

const AttachmentRepository = require('./AttachmentRepository');
const DataPassRepository = require('./DataPassRepository.js');
const DataPassQcFlagRepository = require('./DataPassQcFlagRepository.js');
const DataPassRunRepository = require('./DataPassRunRepository');
const DataPassVersionRepository = require('./DataPassVersionRepository.js');
const DataPassVersionStatusRepository = require('./DataPassVersionStatusRepository.js');
const DetectorRepository = require('./DetectorRepository');
const DplDetectorRepository = require('./dpl/DplDetectorRepository.js');
const DplProcessExecutionRepository = require('./dpl/DplProcessExecutionRepository.js');
const DplProcessRepository = require('./dpl/DplProcessRepository.js');
const DplProcessTypeRepository = require('./dpl/DplProcessTypeRepository.js');
const EnvironmentHistoryItemRepository = require('./EnvironmentHistoryItemRepository.js');
const EnvironmentRepository = require('./EnvironmentRepository');
const EorReasonRepository = require('./EorReasonRepository');
const FlpRoleRepository = require('./FlpRoleRepository');
const GaqDetectorRepository = require('./GaqDetectorRepository.js');
const GaqSummaryInvalidationRepository = require('./GaqSummaryInvalidationRepository.js');
const GaqSummaryRepository = require('./GaqSummaryRepository.js');
const HostRepository = require('./HostRepository.js');
const LhcFillRepository = require('./LhcFillRepository');
const LhcFillStatisticsRepository = require('./LhcFillStatisticsRepository.js');
const LhcPeriodRepository = require('./LhcPeriodRepository');
const LhcPeriodStatisticsRepository = require('./LhcPeriodStatisticsRepository');
const LogEnvironmentsRepository = require('./LogEnvironmentsRepository');
const LogLhcFillsRepository = require('./LogLhcFillsRepository');
const LogDataPassesRepository = require('./LogDataPassesRepository');
const LogSimulationPassesRepository = require('./LogSimulationPassesRepository');
const LogRepository = require('./LogRepository');
const LogRunsRepository = require('./LogRunsRepository');
const LogTagsRepository = require('./LogTagsRepository');
const QcFlagRepository = require('./QcFlagRepository.js');
const QcFlagEffectivePeriodRepository = require('./QcFlagEffectivePeriodRepository.js');
const QcFlagTypeRepository = require('./QcFlagTypeRepository.js');
const QcFlagVerificationRepository = require('./QcFlagVerificationRepository.js');
const ReasonTypeRepository = require('./ReasonTypeRepository');
const RunDetectorsRepository = require('./RunDetectorsRepository');
const RunRepository = require('./RunRepository');
const RunTagsRepository = require('./RunTagsRepository');
const RunTypeRepository = require('./RunTypeRepository');
const SimulationPassRepository = require('./SimulationPassRepository.js');
const SimulationPassQcFlagRepository = require('./SimulationPassQcFlagRepository.js');
const StableBeamRunsRepository = require('./StableBeamRunsRepository.js');
const TagRepository = require('./TagRepository');
const CtpTriggerCountersRepository = require('./CtpTriggerCountersRepository');
const UserRepository = require('./UserRepository');

module.exports = {
    AttachmentRepository,
    DataPassRepository,
    DataPassQcFlagRepository,
    DataPassRunRepository,
    DataPassVersionRepository,
    DataPassVersionStatusRepository,
    DetectorRepository,
    DplDetectorRepository,
    DplProcessExecutionRepository,
    DplProcessRepository,
    DplProcessTypeRepository,
    EnvironmentHistoryItemRepository,
    EnvironmentRepository,
    EorReasonRepository,
    FlpRoleRepository,
    GaqDetectorRepository,
    GaqSummaryInvalidationRepository,
    GaqSummaryRepository,
    HostRepository,
    LhcFillRepository,
    LhcFillStatisticsRepository,
    LhcPeriodRepository,
    LhcPeriodStatisticsRepository,
    LogEnvironmentsRepository,
    LogLhcFillsRepository,
    LogDataPassesRepository,
    LogSimulationPassesRepository,
    LogRepository,
    LogRunsRepository,
    LogTagsRepository,
    QcFlagRepository,
    QcFlagEffectivePeriodRepository,
    QcFlagTypeRepository,
    QcFlagVerificationRepository,
    ReasonTypeRepository,
    RunDetectorsRepository,
    RunRepository,
    RunTagsRepository,
    RunTypeRepository,
    SimulationPassRepository,
    SimulationPassQcFlagRepository,
    StableBeamRunsRepository,
    TagRepository,
    CtpTriggerCountersRepository,
    UserRepository,
};
