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
const { repositories: { QcFlagRepository } } = require('../../lib/database');
const { expect } = require('chai');
const request = require('supertest');
const { server } = require('../../lib/application');
const { resetDatabaseContent } = require('../utilities/resetDatabaseContent.js');
const { qcFlagService } = require('../../lib/server/services/qualityControlFlag/QcFlagService');
const { BkpRoles } = require('../../lib/domain/enums/BkpRoles.js');
const { dataPassService } = require('../../lib/server/services/dataPasses/DataPassService.js');
const { expectSuccessStatus } = require('./utils.js');

module.exports = () => {
    before(resetDatabaseContent);
    describe('GET /api/qcFlags/:id', () => {
        it('should successfully fetch one QC flag', async () => {
            const response = await request(server).get('/api/qcFlags/4');
            expect(response.status).to.be.equal(200);
            const { data: qcFlag } = response.body;
            expect(qcFlag).to.be.eql({
                id: 4,
                deleted: false,
                from: new Date('2022-03-22 02:46:40').getTime(),
                to: new Date('2022-03-22 04:46:40').getTime(),
                comment: 'Some qc comment 4',
                origin: null,
                createdAt: new Date('2024-02-13 11:57:19').getTime(),
                updatedAt: new Date('2024-02-13 11:57:19').getTime(),
                runNumber: 1,
                detectorId: 1,
                createdById: 2,
                verifications: [
                    {
                        id: 1,
                        comment: 'FLAG IS OK',
                        flagId: 4,
                        createdById: 1,
                        createdBy: { id: 1, externalId: 1, name: 'John Doe' },
                        createdAt: new Date('2024-02-13 12:57:19').getTime(),
                    },
                ],

                createdBy: { id: 2, externalId: 456, name: 'Jan Jansen' },
                flagTypeId: 13,
                flagType: { id: 13, name: 'Bad', method: 'Bad', mcReproducible: false, bad: true, archived: false, color: null },
                effectivePeriods: [],
            });
        });

        it('should send error that QC flag with given id cannot be found', async () => {
            const response = await request(server).get('/api/qcFlags/99999');
            expect(response.status).to.be.equal(404);
            const { errors } = response.body;
            expect(errors).to.be.eql([
                {
                    status: 404,
                    title: 'Not found',
                    detail: 'Quality Control Flag with this id (99999) could not be found',
                },
            ]);
        });
    });

    describe('GET /api/qcFlags/summary', () => {
        it('should successfully get non-empty QC flag summary for data pass', async () => {
            const response = await request(server).get('/api/qcFlags/summary?dataPassId=1');
            expect(response.status).to.be.equal(200);

            const { body: { data } } = response;
            expect(data).to.be.eql({
                106: {
                    1: {
                        missingVerificationsCount: 3,
                        mcReproducible: true,
                        badEffectiveRunCoverage: 0.3333333,
                        explicitlyNotBadEffectiveRunCoverage: 0,
                        minifiedFlags: [
                            {
                                id: 1,
                                comment: "Some qc comment 1",
                                flagType: {
                                    name: "Limited Acceptance MC Reproducible",
                                    color: "#FFFF00"
                                }
                            },
                            {
                                id: 2,
                                comment: "Some qc comment 2",
                                flagType: {
                                    name: "Limited acceptance",
                                    color: "#FFFF00"
                                }
                            },
                            {
                                id: 3,
                                comment: "Some qc comment 3",
                                flagType: {
                                    name: "Bad",
                                    color: null
                                }
                            }
                        ],
                    },
                    16: {
                        badEffectiveRunCoverage: 0,
                        explicitlyNotBadEffectiveRunCoverage: 1,
                        mcReproducible: false,
                        missingVerificationsCount: 1,
                        minifiedFlags: [
                            {
                                id: 7,
                                comment: "Some qc comment 7",
                                flagType: {
                                    name: "Good",
                                    color: null
                                }
                            }
                        ],
                    },
                    22: {
                        badEffectiveRunCoverage: 0.2222222,
                        explicitlyNotBadEffectiveRunCoverage: 0.7777778,
                        mcReproducible: false,
                        missingVerificationsCount: 2,
                        minifiedFlags: [
                            {
                                comment: "lala",
                                flagType: {
                                    color: null,
                                    name: "Good",
                                },
                                id: 300,
                            }
                        ],
                    } 
                },
                107: {
                    1: {
                        badEffectiveRunCoverage: 0.2403462,
                        explicitlyNotBadEffectiveRunCoverage: 0.7596538,
                        mcReproducible: true,
                        missingVerificationsCount: 2,
                        minifiedFlags: [
                            {
                                id: 202,
                                comment: "Some qc comment 1",
                                flagType: {
                                    name: "Good",
                                    color: null
                                }
                            },
                            {
                                id: 201,
                                comment: "Some qc comment 1",
                                flagType: {
                                    name: "Limited Acceptance MC Reproducible",
                                    color: "#FFFF00"
                                }
                            }
                        ],
                    },
                    2: {
                        badEffectiveRunCoverage: 0,
                        explicitlyNotBadEffectiveRunCoverage: 1,
                        mcReproducible: false,
                        missingVerificationsCount: 1,
                        minifiedFlags: [
                           {
                                id: 203,
                                comment: "Some qc comment 1",
                                flagType: {
                                    name: "Good",
                                    color: null
                                }
                            }
                        ],
                    },
                },
            });
        });

        it('should successfully get non-empty QC flag summary with MC.Reproducible interpreted as not-bad for data pass', async () => {
            const response = await request(server).get('/api/qcFlags/summary?dataPassId=1&mcReproducibleAsNotBad=true');
            expect(response.status).to.be.equal(200);
            const { body: { data } } = response;
            expect(data).to.be.eql({
                106: {
                    1: {
                        missingVerificationsCount: 3,
                        mcReproducible: true,
                        badEffectiveRunCoverage: 0.1111111,
                        explicitlyNotBadEffectiveRunCoverage: 0.2222222,
                        minifiedFlags: [
                            {
                                id: 1,
                                comment: 'Some qc comment 1',
                                flagType: { name: 'Limited Acceptance MC Reproducible', color: '#FFFF00' },
                            },
                            {
                                id: 2,
                                comment: 'Some qc comment 2',
                                flagType: { name: 'Limited acceptance', color: '#FFFF00' },
                            },
                            {
                                id: 3,
                                comment: 'Some qc comment 3',
                                flagType: { name: 'Bad', color: null },
                            },
                        ],
                    },
                    16: {
                        badEffectiveRunCoverage: 0,
                        explicitlyNotBadEffectiveRunCoverage: 1,
                        mcReproducible: false,
                        missingVerificationsCount: 1,
                        minifiedFlags: [
                            {
                                id: 7,
                                comment: 'Some qc comment 7',
                                flagType: { name: 'Good', color: null },
                            },
                        ],
                    },
                    22: {
                        badEffectiveRunCoverage: 0.2222222,
                        explicitlyNotBadEffectiveRunCoverage: 0.7777778,
                        mcReproducible: false,
                        missingVerificationsCount: 2,
                        minifiedFlags: [
                            {  
                                comment: "lala",
                                flagType: {
                                    color: null,
                                    name: "Good",
                                },
                                id: 300,
                            }
                        ],
                    } 
                },
                107: {
                    1: {
                        badEffectiveRunCoverage: 0,
                        explicitlyNotBadEffectiveRunCoverage: 1,
                        mcReproducible: true,
                        missingVerificationsCount: 2,
                        minifiedFlags: [
                            {
                                id: 201,
                                comment: 'Some qc comment 1',
                                flagType: { name: 'Limited Acceptance MC Reproducible', color: '#FFFF00' },
                            },
                            {
                                id: 202,
                                comment: 'Some qc comment 1',
                                flagType: { name: 'Good', color: null },
                            },
                        ],
                    },
                    2: {
                        badEffectiveRunCoverage: 0,
                        explicitlyNotBadEffectiveRunCoverage: 1,
                        mcReproducible: false,
                        missingVerificationsCount: 1,
                        minifiedFlags: [
                            {
                                id: 203,
                                comment: 'Some qc comment 1',
                                flagType: { name: 'Good', color: null },
                            },
                        ],
                    },
                },
            });
        });

        it('should successfully get non-empty QC flags summary for a data pass when filtering by CreatedBy and detectors', async () => {
            {
                const response = await request(server).get('/api/qcFlags/summary?dataPassId=1&detectorIds=22,1'); // VTX and CPV
                expect(response.status).to.be.equal(200);
                const { body: { data } } = response;
                expect(data).to.be.eql({
                 106: {
                        22: {
                            badEffectiveRunCoverage: 0.2222222,
                            explicitlyNotBadEffectiveRunCoverage: 0.7777778,
                            mcReproducible: false,
                            missingVerificationsCount: 2,
                            minifiedFlags: [
                                {
                                    comment: 'lala',
                                    flagType: {
                                        color: null,
                                        name: 'Good',
                                    },
                                    id: 300,
                                }
                            ]
                        },
                        1: {
                            missingVerificationsCount: 3,
                            mcReproducible: true,
                            badEffectiveRunCoverage: 0.3333333,
                            explicitlyNotBadEffectiveRunCoverage: 0,
                            minifiedFlags: [
                                {
                                    comment: "Some qc comment 1",
                                    flagType: {
                                        color: "#FFFF00",
                                        name: "Limited Acceptance MC Reproducible",
                                    },
                                    id: 1,
                                },
                                {
                                    comment: "Some qc comment 2",
                                    flagType: {
                                        color: "#FFFF00",
                                        name: "Limited acceptance",
                                    },
                                    id: 2,
                                },
                                {
                                    comment: "Some qc comment 3",
                                    flagType: {
                                        color: null,
                                        name: 'Bad',
                                    },
                                    id: 3,
                                }
                            ],
                        },
                    },
                    107: {
                        1: {
                            badEffectiveRunCoverage: 0.2403462,
                            explicitlyNotBadEffectiveRunCoverage: 0.7596538,
                            mcReproducible: true,
                            missingVerificationsCount: 2,
                            minifiedFlags: [
                                {
                                    comment: "Some qc comment 1",
                                    flagType: {
                                        color: null,
                                        name: "Good",
                                    },
                                    id: 202,
                                },
                                {
                                    comment: "Some qc comment 1",
                                    flagType: {
                                        color: "#FFFF00",
                                        name: "Limited Acceptance MC Reproducible",
                                    },
                                    id: 201,
                                },
                            ],
                        },
                    },
                });
            }

            {
                const response = await request(server).get('/api/qcFlags/summary?dataPassId=1&detectorIds=22,1&filter[createdBy][names]=Anonymous&filter[createdBy][operator]=none'); // VTX and CPV
                expect(response.status).to.be.equal(200);
                const { body: { data } } = response;
                expect(data).to.be.eql({
                    106: {
                        22: {
                            badEffectiveRunCoverage: 0,
                            explicitlyNotBadEffectiveRunCoverage: 0.7777778,
                            mcReproducible: false,
                            missingVerificationsCount: 1,
                            minifiedFlags: [
                                {
                                    comment: 'lala',
                                    flagType: {
                                        color: null,
                                        name: 'Good',
                                    },
                                    id: 300,
                                }
                            ]
                        },
                        1: {
                            missingVerificationsCount: 3,
                            mcReproducible: true,
                            badEffectiveRunCoverage: 0.3333333,
                            explicitlyNotBadEffectiveRunCoverage: 0,
                            minifiedFlags: [
                                {
                                    comment: "Some qc comment 1",
                                    flagType: {
                                        color: "#FFFF00",
                                        name: "Limited Acceptance MC Reproducible",
                                    },
                                    id: 1,
                                },
                                {
                                    comment: "Some qc comment 2",
                                    flagType: {
                                        color: "#FFFF00",
                                        name: "Limited acceptance",
                                    },
                                    id: 2,
                                },
                                {
                                    comment: "Some qc comment 3",
                                    flagType: {
                                        color: null,
                                        name: 'Bad',
                                    },
                                    id: 3,
                                }
                            ],
                        },
                    },
                    107: {
                        1: {
                            badEffectiveRunCoverage: 0.2403462,
                            explicitlyNotBadEffectiveRunCoverage: 0.7596538,
                            mcReproducible: true,
                            missingVerificationsCount: 2,
                            minifiedFlags: [
                                {
                                    comment: "Some qc comment 1",
                                    flagType: {
                                        color: null,
                                        name: "Good",
                                    },
                                    id: 202,
                                },
                                {
                                    comment: "Some qc comment 1",
                                    flagType: {
                                        color: "#FFFF00",
                                        name: "Limited Acceptance MC Reproducible",
                                    },
                                    id: 201,
                                },
                            ],
                        },
                    },
                });
            }
        });

        it('should successfully get non-empty QC flag summary for simulation pass', async () => {
            const response = await request(server).get('/api/qcFlags/summary?simulationPassId=1');
            expect(response.status).to.be.equal(200);
            const { body: { data } } = response;
            expect(data).to.be.eql({
                106: {
                    1: {
                        missingVerificationsCount: 2,
                        mcReproducible: false,
                        badEffectiveRunCoverage: 0.9288889,
                        explicitlyNotBadEffectiveRunCoverage: 0,
                        minifiedFlags: [
                            {
                                id: 5,
                                comment: 'Some qc comment 4',
                                flagType: { name: 'Bad', color: null },
                            },
                            {
                                id: 6,
                                comment: 'Some qc comment 4',
                                flagType: { name: 'Bad', color: null },
                            },
                        ],
                    },
                },
            });
        });

        it('should successfully get non-empty QC summary of synchronous flags for given LHC period', async () => {
            const response = await request(server).get('/api/qcFlags/summary?lhcPeriodId=1');
            expect(response.status).to.be.equal(200);
            const { body: { data } } = response;
            expect(data).to.be.eql({
                56: {
                    // FT0
                    7: {
                        missingVerificationsCount: 1,
                        mcReproducible: false,
                        badEffectiveRunCoverage: 0.1666667,
                        explicitlyNotBadEffectiveRunCoverage: 0.8333333,
                        minifiedFlags: [
                            {
                                id: 100,
                                comment: 'first part good',
                                flagType: { name: 'Good', color: null },
                            },
                            {
                                id: 101,
                                comment: 'second part bad',
                                flagType: { name: 'Bad PID', color: null },
                            },
                        ],
                    },

                    // ITS
                    4: {
                        missingVerificationsCount: 1,
                        mcReproducible: false,
                        badEffectiveRunCoverage: 0,
                        explicitlyNotBadEffectiveRunCoverage: 1,
                        minifiedFlags: [
                            {
                                id: 102,
                                comment: 'all good',
                                flagType: { name: 'Good', color: null },
                            },
                        ],
                    },
                },
            });
        });

        it('should return 400 when bad query parameter provided', async () => {
            {
                const response = await request(server).get('/api/qcFlags/summary');
                expect(response.status).to.be.equal(400);
                const { errors } = response.body;
                const titleError = errors.find((err) => err.source.pointer === '/data/attributes/query');
                expect(titleError.detail).to.equal('"query" must contain at least one of [dataPassId, simulationPassId, lhcPeriodId]');
            }
            {
                const response = await request(server).get('/api/qcFlags/summary?simulationPassId=1&dataPassId=1');
                expect(response.status).to.be.equal(400);
                const { errors } = response.body;
                const titleError = errors.find((err) => err.source.pointer === '/data/attributes/query');
                expect(titleError.detail).to
                    .equal('"query" contains a conflict between exclusive peers [dataPassId, simulationPassId, lhcPeriodId]');
            }
        });
    });

    describe('GET /api/qcFlags/summary/gaq', () => {
        it('should successfully get non-empty GAQ summary for data pass', async () => {
            const relations = { user: { roles: ['admin'], externalUserId: 456 } };
            const limitedAccMCTypeId = 5;
            const itsId = 4;
            await qcFlagService.create(
                [{ from: null, to: null, flagTypeId: limitedAccMCTypeId }],
                { runNumber: 54, dataPassIdentifier: { id: 3 }, detectorIdentifier: { detectorId: itsId } },
                relations,
            );

            const response = await request(server).get('/api/qcFlags/summary/gaq?dataPassId=3&runNumber=54');
            expect(response.status).to.be.equal(200);
            const { body: { data } } = response;
            expect(data).to.be.eql({
                    missingVerificationsCount: 1,
                    mcReproducible: true,
                    badEffectiveRunCoverage: 1,
                    explicitlyNotBadEffectiveRunCoverage: 0,
                    undefinedQualityPeriodsCount: 0,
                },
            );
        });

        it('should return empty GAQ summary if no data exists for given dataPassId & runNumber combination', async () => {
            const response = await request(server).get('/api/qcFlags/summary/gaq?dataPassId=3&runNumber=999');
            expect(response.status).to.equal(200);
            const { body: { data } } = response;
            expect(data).to.eql({});
        });

        it('should return 400 if dataPassId is not positive', async () => {
            const response = await request(server).get('/api/qcFlags/summary/gaq?dataPassId=-1&runNumber=54');
            expect(response.status).to.equal(400);
            expect(response.body.errors[0].detail).to.equal('"query.dataPassId" must be a positive number');
        });

        it('should return 400 if runNumber is not positive', async () => {
            const response = await request(server).get('/api/qcFlags/summary/gaq?dataPassId=3&runNumber=-10');
            expect(response.status).to.equal(400);
            expect(response.body.errors[0].detail).to.equal('"query.runNumber" must be a positive number');
        });

        it('should return 400 if dataPassId is not a number', async () => {
            const response = await request(server).get('/api/qcFlags/summary/gaq?dataPassId=abc&runNumber=54');
            expect(response.status).to.equal(400);
            const { errors } = response.body;
            expect(errors[0].detail).to.equal('"query.dataPassId" must be a number');
        });

        it('should return 400 if runNumber is not a number', async () => {
            const response = await request(server).get('/api/qcFlags/summary/gaq?dataPassId=3&runNumber=abc');
            expect(response.status).to.equal(400);
            const { errors } = response.body;
            expect(errors[0].detail).to.equal('"query.runNumber" must be a number');
        });

        it('should return 400 when runNumber parameter is missing', async () => {
            const response = await request(server).get('/api/qcFlags/summary/gaq?dataPassId=3');
            expect(response.status).to.be.equal(400);
            const { errors } = response.body;
            const titleError = errors.find((err) => err.source.pointer === '/data/attributes/query/runNumber');
            expect(titleError.detail).to.equal('"query.runNumber" is required');
        });

        it('should return 400 when dataPassId parameter is missing', async () => {
            const response = await request(server).get('/api/qcFlags/summary/gaq?runNumber=54');
            expect(response.status).to.be.equal(400);
            const { errors } = response.body;
            const titleError = errors.find((err) => err.source.pointer === '/data/attributes/query/dataPassId');
            expect(titleError.detail).to.equal('"query.dataPassId" is required');
        });
    });

    describe('GET /api/qcFlags/perDataPass and /api/qcFlags/perSimulationPass', () => {
        it('should successfully fetch QC flags for data pass', async () => {
            const response = await request(server)
                .get('/api/qcFlags/perDataPass?dataPassId=1&runNumber=106&detectorId=1');
            expect(response.status).to.be.equal(200);
            const { data, meta } = response.body;
            expect(meta).to.be.eql({ page: { totalCount: 3, pageCount: 1 } });
            expect(data).to.be.an('array');
            expect(data).to.be.lengthOf(3);
            expect(data.map(({ qcFlagId }) => qcFlagId)).to.have.all.members([1, 2, 3]);
        });

        it('should successfully fetch QC flags for simulation pass', async () => {
            const response = await request(server)
                .get('/api/qcFlags/perSimulationPass?simulationPassId=1&runNumber=106&detectorId=1');
            expect(response.status).to.be.equal(200);
            const { data, meta } = response.body;
            expect(meta).to.be.eql({ page: { totalCount: 2, pageCount: 1 } });
            expect(data).to.be.an('array');
            expect(data).to.be.lengthOf(2);
            expect(data[0].qcFlagId).to.be.equal(6);
        });

        it('should support pagination', async () => {
            const response = await request(server)
                .get('/api/qcFlags/perDataPass?dataPassId=1&runNumber=106&detectorId=1&page[offset]=1&page[limit]=2');
            expect(response.status).to.be.equal(200);
            const { data: qcFlags } = response.body;
            expect(qcFlags).to.be.an('array');
            expect(qcFlags.map(({ qcFlagId }) => qcFlagId)).to.have.ordered.deep.members([2, 1]);
        });
        it('should return 400 when bad query parameter provided', async () => {
            {
                const response = await request(server).get('/api/qcFlags/perDataPass?a=1');
                expect(response.status).to.be.equal(400);
                const { errors } = response.body;
                const titleError = errors.find((err) => err.source.pointer === '/data/attributes/query/a');
                expect(titleError.detail).to.equal('"query.a" is not allowed');
            }
            {
                const response = await request(server).get('/api/qcFlags/perSimulationPass?a=1');
                expect(response.status).to.be.equal(400);
                const { errors } = response.body;
                const titleError = errors.find((err) => err.source.pointer === '/data/attributes/query/a');
                expect(titleError.detail).to.equal('"query.a" is not allowed');
            }
        });
        it('should return 400 if the limit is below 1', async () => {
            {
                const response = await request(server)
                    .get('/api/qcFlags/perDataPass?dataPassId=1&runNumber=106&detectorId=1&page[offset]=1&page[limit]=0');
                expect(response.status).to.be.equal(400);
                const { errors } = response.body;
                const titleError = errors.find((err) => err.source.pointer === '/data/attributes/query/page/limit');
                expect(titleError.detail).to.equal('"query.page.limit" must be greater than or equal to 1');
            }
        });


        it('should successfuly fiter data pass flags by created by name', async () => {
            const dataPassId = 1;
            const runNumber = 107;
            const detectorId = 1;
            {
                const response = await request(server)
                    .get(`/api/qcFlags/perDataPass?dataPassId=${dataPassId}&runNumber=${runNumber}&detectorId=${detectorId}&filter[createdBy][names]=John%20Doe&filter[createdBy][operator]=or`);
                expect(response.body.data).to.be.lengthOf(2);
            }

            {
                const response = await request(server)
                    .get(`/api/qcFlags/perDataPass?dataPassId=${dataPassId}&runNumber=${runNumber}&detectorId=${detectorId}&filter[createdBy][names]=John%20Doe&filter[createdBy][operator]=none`);
                expect(response.body.data).to.be.lengthOf(0);
            }
        });

        it('should get error when not supported operator is provided when filtering data pass QC flags by createdBy name ', async () => {
            const dataPassId = 1;
            const runNumber = 106;
            const detectorId = 1;
            {
                const response = await request(server)
                    .get(`/api/qcFlags/perDataPass?dataPassId=${dataPassId}&runNumber=${runNumber}&detectorId=${detectorId}&filter[createdBy][names]=Jan%20Jansen&filter[createdBy][operator]=SOME_OPERATOR`);
                expect(response.body.errors[0].detail).eql('\"query.filter.createdBy.operator\" must be one of [or, none]');
            }
        });

        it('should successfuly fiter simulation pass flags by created by name', async () => {
            const simulationPassId = 1;
            const runNumber = 106;
            const detectorId = 1;
            {
                const response = await request(server)
                    .get(`/api/qcFlags/perSimulationPass?simulationPassId=${simulationPassId}&runNumber=${runNumber}&detectorId=${detectorId}&filter[createdBy][names]=Jan%20Jansen&filter[createdBy][operator]=or`);
                expect(response.body.data).to.be.lengthOf(2);
            }

            {
                const response = await request(server)
                    .get(`/api/qcFlags/perSimulationPass?simulationPassId=${simulationPassId}&runNumber=${runNumber}&detectorId=${detectorId}&filter[createdBy][names]=Jan%20Jansen&filter[createdBy][operator]=none`);
                expect(response.body.data).to.be.lengthOf(0);
            }
        });

        it('should get error when not supported operator is provided when filtering simulation pass QC flags by createdBy name ', async () => {
            const simulationPassId = 1;
            const runNumber = 106;
            const detectorId = 1;
            {
                const response = await request(server)
                    .get(`/api/qcFlags/perSimulationPass?simulationPassId=${simulationPassId}&runNumber=${runNumber}&detectorId=${detectorId}&filter[createdBy][names]=Jan%20Jansen&filter[createdBy][operator]=SOME_OPERATOR`);
                expect(response.body.errors[0].detail).eql('\"query.filter.createdBy.operator\" must be one of [or, none]');
            }
        });

    });

    describe('GET /api/qcFlags/synchronous', () => {
        it('should successfully fetch synchronous flags', async () => {
            const runNumber = 56;
            const detectorId = 7;
            const response = await request(server).get(`/api/qcFlags/synchronous?runNumber=${runNumber}&detectorId=${detectorId}`);
            expect(response.status).to.be.equal(200);
            const { data: flags, meta } = response.body;
            expect(meta).to.be.eql({ page: { totalCount: 3, pageCount: 1 } });
            expect(flags.map(({ id }) => id)).to.have.all.ordered.members([103, 101, 100]);
        });

        it('should successfully fetch synchronous flags with pagination', async () => {
            const runNumber = 56;
            const detectorId = 7;
            {
                const response = await request(server)
                    .get(`/api/qcFlags/synchronous?runNumber=${runNumber}&detectorId=${detectorId}&page[limit]=1&page[offset]=2`);

                expect(response.status).to.be.equal(200);
                const { data: flags, meta } = response.body;
                expect(meta).to.be.eql({ page: { totalCount: 3, pageCount: 3 } });
                expect(flags).to.be.lengthOf(1);
                const [flag] = flags;
                expect(flag.id).to.be.equal(100);
                expect(flag.verifications[0].comment).to.be.equal('good');
            }
        });

        it('should successfuly fiter sync flags by created by name', async () => {
            const runNumber = 56;
            const detectorId = 7;
            {
                const response = await request(server)
                    .get(`/api/qcFlags/synchronous?runNumber=${runNumber}&detectorId=${detectorId}&filter[createdBy][names]=Jan%20Jansen&filter[createdBy][operator]=or`);
                expect(response.body.data).to.be.lengthOf(3);
            }

            {
                const response = await request(server)
                    .get(`/api/qcFlags/synchronous?runNumber=${runNumber}&detectorId=${detectorId}&filter[createdBy][names]=Jan%20Jansen&filter[createdBy][operator]=none`);
                expect(response.body.data).to.be.lengthOf(0);
            }
        });
    });

    describe('POST /api/qcFlags', () => {
        it('should successfully create QC flag instance for data pass', async () => {
            const qcFlagCreationParameters = {
                from: new Date('2019-08-09 01:29:50').getTime(),
                to: new Date('2019-08-09 05:40:00').getTime(),
                comment: 'VERY INTERESTING REMARK',
                flagTypeId: 2,
                runNumber: 106,
                dataPassId: 1,
                detectorId: 1,
            };

            const response = await request(server).post('/api/qcFlags?token=admin').send(qcFlagCreationParameters);
            expect(response.status).to.be.equal(201);
            const [createdQcFlag] = response.body.data;

            const { dataPassId, ...expectedProperties } = qcFlagCreationParameters;
            {
                const { from, to, comment, flagTypeId, runNumber, detectorId } = createdQcFlag;
                expect({ from, to, comment, flagTypeId, runNumber, detectorId }).to.be.eql(expectedProperties);
            }
            {
                const { from, to, comment, flagTypeId, runNumber, detectorId, dataPasses } = await QcFlagRepository.findOne({
                    include: [{ association: 'dataPasses' }],
                    where: {
                        id: createdQcFlag.id,
                    },
                });
                expect({ from: from.getTime(), to: to.getTime(), comment, flagTypeId, runNumber, detectorId }).to
                    .be.eql(expectedProperties);
                expect(dataPasses.map(({ id }) => id)).to.have.all.members([dataPassId]);
            }
        });

        it('should successfully create QC flag instance for data pass with GLO detector', async () => {
            const qcFlagCreationParameters = {
                from: null,
                to: null,
                comment: 'VERY INTERESTING REMARK',
                flagTypeId: 2,
                runNumber: 106,
                dataPassId: 1,
                detectorId: 21,
            };

            const response = await request(server).post('/api/qcFlags?token=det-glo').send(qcFlagCreationParameters);
            expect(response.status).to.be.equal(201);
            const [createdQcFlag] = response.body.data;
            const { dataPassId } = qcFlagCreationParameters;
            {
                const { comment, flagTypeId, runNumber, detectorId } = createdQcFlag;
                expect({ comment, flagTypeId, runNumber, detectorId }).to.be.eql({
                    comment: qcFlagCreationParameters.comment,
                    flagTypeId: qcFlagCreationParameters.flagTypeId,
                    runNumber: qcFlagCreationParameters.runNumber,
                    detectorId: qcFlagCreationParameters.detectorId,
                });
            }
            {
                const { comment, flagTypeId, runNumber, detectorId, dataPasses } = await QcFlagRepository.findOne({
                    include: [{ association: 'dataPasses' }],
                    where: {
                        id: createdQcFlag.id,
                    },
                });
                expect({ comment, flagTypeId, runNumber, detectorId }).to.be.eql({
                    comment: qcFlagCreationParameters.comment,
                    flagTypeId: qcFlagCreationParameters.flagTypeId,
                    runNumber: qcFlagCreationParameters.runNumber,
                    detectorId: qcFlagCreationParameters.detectorId,
                });
                expect(dataPasses.map(({ id }) => id)).to.have.all.members([dataPassId]);
            }
        });

        it('should successfully create QC flag instance for simulation pass', async () => {
            const qcFlagCreationParameters = {
                from: new Date('2019-08-09 01:29:50').getTime(),
                to: new Date('2019-08-09 05:40:00').getTime(),
                comment: 'VERY INTERESTING REMARK',
                flagTypeId: 2,
                runNumber: 106,
                simulationPassId: 1,
                detectorId: 1,
            };

            const response = await request(server).post('/api/qcFlags?token=det-cpv').send(qcFlagCreationParameters);
            expect(response.status).to.be.equal(201);
            const [createdQcFlag] = response.body.data;
            const { simulationPassId, ...expectedProperties } = qcFlagCreationParameters;
            {
                const { from, to, comment, flagTypeId, runNumber, detectorId } = createdQcFlag;
                expect({ from, to, comment, flagTypeId, runNumber, detectorId }).to.be.eql(expectedProperties);
            }
            {
                const { from, to, comment, flagTypeId, runNumber, detectorId, simulationPasses }
                    = await QcFlagRepository.findOne({
                        include: [{ association: 'simulationPasses' }],
                        where: {
                            id: createdQcFlag.id,
                        },
                    });
                expect({ from: from.getTime(), to: to.getTime(), comment, flagTypeId, runNumber, detectorId }).to
                    .be.eql(expectedProperties);
                expect(simulationPasses.map(({ id }) => id)).to.have.all.members([simulationPassId]);
            }
        });


        it('should create and verify QC flag instance when verify option is provided', async () => {
            const qcFlagCreationParameters = {
                from: null,
                to: null,
                comment: 'Auto verified flag',
                flagTypeId: 2,
                runNumber: 106,
                simulationPassId: 1,
                detectorId: 1,
                verify: true,
            };

            const response = await request(server).post('/api/qcFlags?token=det-cpv').send(qcFlagCreationParameters);

            expectSuccessStatus(response, 201);

            const [createdQcFlag] = response.body.data;
            expect(createdQcFlag.verifications).to.be.an('array').that.has.lengthOf(1);

            const [verification] = createdQcFlag.verifications;
            expect(verification.flagId).to.equal(createdQcFlag.id);
            expect(verification.comment).to.be.null;
            expect(verification.createdById).to.equal(createdQcFlag.createdById);
        });


        it('should successfully create multiple QC flag instances for data pass', async () => {
            const qcFlagCreationParameters = {
                from: 1565294400001,
                to: 1565297000000,
                comment: 'VERY INTERESTING REMARK',
                flagTypeId: 2,
                dataPassId: 5,
                runDetectors: [{ runNumber: 56, detectorIds: [4] }, { runNumber: 49, detectorIds: [4, 7] }],
            };
            const response = await request(server).post('/api/qcFlags?token=admin').send(qcFlagCreationParameters);
            expect(response.status).to.be.equal(201);
            const { data: createdQcFlags } = response.body;
            expect(createdQcFlags).to.be.lengthOf(3);
            const createdFlagsShared = createdQcFlags.map(({ from, to, comment, flagTypeId }) => ({ from, to, comment, flagTypeId }));
            expect(createdFlagsShared).to.be.eql(Array(3).fill({
                from: qcFlagCreationParameters.from,
                to: qcFlagCreationParameters.to,
                comment: qcFlagCreationParameters.comment,
                flagTypeId: qcFlagCreationParameters.flagTypeId,
            }));
            expect(createdQcFlags.filter(({ runNumber }) => runNumber === 56).length).to.be.equal(1);
            expect(createdQcFlags.filter(({ runNumber }) => runNumber === 49).length).to.be.equal(2);
            expect(createdQcFlags.find(({ runNumber, detectorId }) => runNumber === 49 && detectorId === 4)).to.exist;
            expect(createdQcFlags.find(({ runNumber, detectorId }) => runNumber === 49 && detectorId === 7)).to.exist;
            expect(createdQcFlags.find(({ runNumber, detectorId }) => runNumber === 56 && detectorId === 4)).to.exist;
        });

        it('should fail to create QC flag instance when runDetectors and runNumber or detectorId are specified', async () => {
            const qcFlagCreationParameters = {
                from: new Date('2019-08-09 01:29:50').getTime(),
                to: new Date('2019-08-09 05:40:00').getTime(),
                comment: 'VERY INTERESTING REMARK',
                flagTypeId: 2,
                runNumber: 106,
                dataPassId: 1,
                detectorId: 1,
                runDetectors: [
                    {
                        runNumber: 106,
                        detectorIds: [1],
                    },
                ],
            };
            const response = await request(server).post('/api/qcFlags?token=admin').send(qcFlagCreationParameters);
            expect(response.status).to.be.equal(400);
            const { errors } = response.body;
            expect(errors).to.be.eql([
                {
                    status: '422',
                    source: {
                        pointer: '/data/attributes/body/runNumber',
                    },
                    title: 'Invalid Attribute',
                    detail: 'runNumber is not allowed when runDetectors is provided.',
                },
                {
                    status: '422',
                    source: {
                        pointer: '/data/attributes/body/detectorId',
                    },
                    title: 'Invalid Attribute',
                    detail: 'detectorId is not allowed when runDetectors is provided.',
                },
            ]);
        });

        it('should fail to create QC flag instance when dataPass and simulation are both specified', async () => {
            const qcFlagCreationParameters = {
                from: new Date('2019-08-09 01:29:50').getTime(),
                to: new Date('2019-08-09 05:40:00').getTime(),
                comment: 'VERY INTERESTING REMARK',
                flagTypeId: 2,
                runNumber: 106,
                simulationPassId: 1,
                dataPassId: 1,
                detectorId: 1,
            };

            const response = await request(server).post('/api/qcFlags?token=admin').send(qcFlagCreationParameters);
            expect(response.status).to.be.equal(400);
            const { errors } = response.body;
            expect(errors).to.be.eql([
                {
                    status: '422',
                    source: {
                        pointer: '/data/attributes/body',
                    },
                    title: 'Invalid Attribute',
                    detail: '"body" contains a conflict between exclusive peers [dataPassId, simulationPassId]',
                },
            ]);
        });

        it('should fail to create a QC flag on a frozen data pass', async () => {
            const qcFlagCreationParameters = {
                from: new Date('2019-08-09 01:29:50').getTime(),
                to: new Date('2019-08-09 05:40:00').getTime(),
                comment: 'VERY INTERESTING REMARK',
                flagTypeId: 2,
                runNumber: 106,
                dataPassId: 1,
                detectorId: 1,
            };

            await dataPassService.setFrozenState({ id: 1 }, true);

            const response = await request(server).post('/api/qcFlags?token=admin').send(qcFlagCreationParameters);
            expect(response.status).to.be.equal(400);
            const { errors } = response.body;
            expect(errors).to.be.eql([
                {
                    status: 400,
                    title: 'Service unavailable',
                    detail: 'Cannot create QC flag when datapass is frozen',
                },
            ]);

            await dataPassService.setFrozenState({ id: 1 }, false);
        });
    });

    describe('DELETE /api/qcFlags/:id', () => {
        it('should fail to delete QC flag which is verified', async () => {
            const id = 4;
            const response = await request(server).delete(`/api/qcFlags/${id}?token=admin`);
            expect(response.status).to.be.equal(409);
            const { errors } = response.body;
            expect(errors).to.be.eql([
                {
                    status: 409,
                    title: 'The request conflicts with existing data',
                    detail: 'Cannot delete QC flag which is verified',
                },
            ]);
        });

        it('should fail to delete QC flag when not being admin', async () => {
            const id = 5;
            const response = await request(server).delete(`/api/qcFlags/${id}`);
            expect(response.status).to.be.equal(403);
            const { errors } = response.body;
            expect(errors).to.be.eql([
                {
                    status: '403',
                    title: 'Access denied',
                },
            ]);
        });

        it('should fail to delete a QC flag in a frozen data pass', async () => {
            await dataPassService.setFrozenState({ id: 1 }, true);
            const id = 2;
            const response = await request(server).delete(`/api/qcFlags/${id}?token=admin`);

            expect(response.status).to.be.equal(400);
            expect(response.body).to.eql({
                errors: [{
                    status: 400,
                    title: 'Service unavailable',
                    detail: 'Cannot delete QC flag when datapass is frozen',
                }],
            });
            await dataPassService.setFrozenState({ id: 1 }, false);
        });

        it('should successfully delete QC flag as admin', async () => {
            const id = 2;
            const response = await request(server).delete(`/api/qcFlags/${id}?token=admin`);

            expect(response.status).to.be.equal(200);
            expect(response.body.data.id).to.be.equal(id);
        });
    });

    describe('DELETE /api/qcFlags/perDataPass', () => {
        it('should fail to delete QC flags for a given data pass when missing role "alice-dpg-async-qc-admin"', async () => {
            const dataPassId = 1;
            const response = await request(server).delete(`/api/qcFlags/perDataPass?dataPassId=${dataPassId}`);
            expect(response.status).to.be.equal(403);
            const { errors } = response.body;
            expect(errors).to.be.eql([
                {
                    status: '403',
                    title: 'Access denied',
                },
            ]);
        });

        it('should successfully delete all QC flags for a given data pass, counting only flags which were not already deleted', async () => {
            const dataPassId = 1;
            const countNotDeletedFlags = () => QcFlagRepository.count({
                where: { deleted: false },
                include: { association: 'dataPasses', required: true, where: { id: dataPassId } },
            });

            const notDeletedFlagsCount = await countNotDeletedFlags();
            expect(notDeletedFlagsCount).to.be.greaterThan(0);

            const response = await request(server)
                .delete(`/api/qcFlags/perDataPass?dataPassId=${dataPassId}&token=${BkpRoles.DPG_ASYNC_QC_ADMIN}`);

            expect(response.status).to.be.equal(200);
            expect(response.body.data.deletedCount).to.equal(notDeletedFlagsCount);
            expect(await countNotDeletedFlags()).to.equal(0);

            // Flags are already deleted, so there is nothing left to delete
            const secondResponse = await request(server)
                .delete(`/api/qcFlags/perDataPass?dataPassId=${dataPassId}&token=${BkpRoles.DPG_ASYNC_QC_ADMIN}`);

            expect(secondResponse.status).to.be.equal(200);
            expect(secondResponse.body.data.deletedCount).to.equal(0);
        });
    });

    describe('POST /api/qcFlags/:id/verify', () => {
        it('should successfully verify QC flag when not being owner', async () => {
            const flagId = 5;
            const comment = 'Ok, VERIFIED';

            const response = await request(server).post(`/api/qcFlags/${flagId}/verify?token=det-cpv`).send({ comment });
            expect(response.status).to.be.equal(201);
            const { body: { data: verifiedFlag } } = response;
            {
                const { verifications } = verifiedFlag;
                const [{ createdBy, createdById, comment, flagId }] = verifications;
                expect({ flagId, comment, createdById, createdBy }).to.be.eql({
                    flagId: 5,
                    createdById: 1,
                    createdBy: { id: 1, externalId: 1, name: 'John Doe' },
                    comment: 'Ok, VERIFIED',
                });
            }
            {
                const fetchedQcFlag = await qcFlagService.getById(flagId);
                expect(fetchedQcFlag).to.be.eql(verifiedFlag);
            }
        });
    });
};
