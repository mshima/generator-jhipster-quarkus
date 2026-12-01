import { describe, expect, it } from 'expect-node';

import { getGithubSamplesGroup, getGithubSamplesGroups } from 'generator-jhipster/ci';

import {
    WORKFLOWS,
    describeChangedSamples,
    describeSample,
    describeSampleGroups,
    samplesGroupFolder,
    samplesGroupMatrix,
    samplesGroups,
} from './describe-samples.mjs';

describe('describe-samples', () => {
    it('should list every samples group of the folder', async () => {
        expect([...WORKFLOWS].sort()).toEqual((await getGithubSamplesGroups(samplesGroupFolder)).sort());
    });

    it('should read the samples of every workflow synchronously, the ones getGithubSamplesGroup reads', async () => {
        for (const group of WORKFLOWS) {
            expect(samplesGroups[group]).toEqual((await getGithubSamplesGroup(samplesGroupFolder, group)).samples);
        }
    });

    it('should describe every sample by its name, with the jdl or the .yo-rc.json it is generated from', () => {
        for (const [group, { samples }] of Object.entries(describeSampleGroups())) {
            for (const name of samples) {
                const sample = describeSample(name);
                // sample-app is generated from its .yo-rc.json, the others from their jdl.
                expect(sample).toMatchObject({
                    workflow: group,
                    jobName: name,
                    defaultCommand: Object.keys(sample.jdls).length > 0 ? 'jdl' : 'app',
                });
            }
        }
    });

    it('should give the samples of the matrix of every workflow for any change', async () => {
        const changed = await describeChangedSamples(['generators/quarkus/files.js']);
        // A workflow whose samples are all disabled, like the parity ones, has no job.
        const workflowsWithJobs = WORKFLOWS.filter(group => samplesGroupMatrix(group).include.length > 0);
        expect(Object.keys(changed).sort()).toEqual(workflowsWithJobs.sort());
    });
});
