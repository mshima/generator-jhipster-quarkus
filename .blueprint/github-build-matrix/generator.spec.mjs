import { beforeAll, describe, expect, it } from 'expect-node';
import { basename, join } from 'path';

import { defaultHelpers as helpers, runResult } from 'generator-jhipster/testing';

import { WORKFLOWS } from '../describe-samples/support/describe-samples.mjs';

const generator = basename(import.meta.dirname);

describe(`generator - ${generator}`, () => {
    // The samples groups, read synchronously: the tests of a describe are declared without awaiting.
    for (const workflow of WORKFLOWS) {
        describe(`with ${workflow}`, () => {
            beforeAll(async () => {
                await helpers.runJHipster(join(import.meta.dirname, 'index.mjs'), { prepareEnvironment: true }).withArguments(workflow);
            });

            it('should match matrix value', () => {
                expect(runResult.generator.matrix).toMatchSnapshot();
            });
        });
    }
});
