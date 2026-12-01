import { createHmac, hkdfSync, randomBytes } from 'node:crypto';
import os from 'os';

import chalk from 'chalk';
import BaseApplicationGenerator from 'generator-jhipster/generators/base-application';

import { entityQuarkusFiles } from './entity-files.js';
import { serverFiles } from './files.js';
import { prepareQuarkusEntity } from './internal/entity.js';

export default class extends BaseApplicationGenerator {
    async beforeQueue() {
        this.jhipsterTemplatesFolders.push(
            // The DTO, the mapper and their tests, and the @NotSortable fragment of the class of an entity
            this.fetchFromInstalledJHipster('spring-boot/templates'),
        );
        await this.dependsOnJHipster('jhipster-quarkus:quarkus:bootstrap');
        await this.dependsOnJHipster('java');
        await this.dependsOnJHipster('server');

        await this.dependsOnJHipster('jhipster:java-simple-application:build-tool');
        await this.dependsOnJHipster('jhipster:java:server');
    }

    get [BaseApplicationGenerator.CONFIGURING]() {
        return this.asConfiguringTaskGroup({
            async configuringTemplateTask() {
                if (!this.jhipsterConfig.cacheProvider) {
                    this.jhipsterConfig.cacheProvider = 'no';
                }
                if (!['caffeine', 'redis', 'no'].includes(this.jhipsterConfig.cacheProvider)) {
                    throw new Error(`Cache provider ${this.jhipsterConfig.cacheProvider} is not supported`);
                }
                const { applicationType, authenticationType, databaseType } = this.jhipsterConfigWithDefaults;
                if (authenticationType === 'session' && (applicationType !== 'monolith' || databaseType === 'no')) {
                    // The session of the server logs in the users of the database, in the application serving the client
                    throw new Error('The authentication type session needs a monolith with a database (sql or mongodb).');
                }
                if (
                    !this.jhipsterConfig.csrfKey &&
                    (authenticationType === 'session' || (authenticationType === 'oauth2' && applicationType !== 'microservice'))
                ) {
                    // The key of the signed CSRF tokens, drawn once and kept, like the key of the remember-me logins
                    this.jhipsterConfig.csrfKey = createCsrfKey(this.options.reproducibleSecrets && this.jhipsterConfig.creationTimestamp);
                }
            },
        });
    }

    get [BaseApplicationGenerator.COMPOSING]() {
        return this.asComposingTaskGroup({
            async composingTemplateTask() {
                const { authenticationType, cacheProvider, clientFramework, databaseType, skipClient } = this.jhipsterConfigWithDefaults;
                await this.composeWithJHipster('jhipster-quarkus:quarkus:base-dependencies');
                await this.composeWithJHipster('jhipster:java-simple-application:code-quality');
                if (!skipClient && clientFramework !== 'no') {
                    await this.composeWithJHipster('jhipster:java:node');
                }
                await this.composeWithJHipster('docker');
                await this.composeWithJHipster('jhipster:java:i18n');
                // The class of each entity, its enums and its domain tests; the persistence fills the sections of the class
                await this.dependsOnJHipster('jhipster:java:domain');

                const languagesGenerator = await this.composeWithJHipster('languages');
                languagesGenerator.writeJavaLanguageFiles = true;

                await this.composeWithJHipster('jhipster-quarkus:quarkus:user-management');
                if (authenticationType === 'jwt') {
                    await this.composeWithJHipster('jhipster-quarkus:quarkus:jwt');
                } else if (authenticationType === 'oauth2') {
                    await this.composeWithJHipster('jhipster-quarkus:quarkus:oauth2');
                } else if (authenticationType === 'session') {
                    await this.composeWithJHipster('jhipster-quarkus:quarkus:session');
                }
                if (databaseType === 'sql') {
                    await this.composeWithJHipster('jhipster-quarkus:quarkus:data-relational');
                } else if (databaseType === 'mongodb') {
                    await this.composeWithJHipster('jhipster-quarkus:quarkus:data-mongodb');
                }
                if (cacheProvider !== 'no') {
                    await this.composeWithJHipster('jhipster-quarkus:quarkus:cache');
                }
            },
        });
    }

    get [BaseApplicationGenerator.POST_PREPARING_EACH_ENTITY]() {
        return this.asPostPreparingEachEntityTaskGroup({
            prepareQuarkusEntity({ application, entity }) {
                if (entity.builtIn || entity.skipServer) return;
                prepareQuarkusEntity({ application, entity });
            },
        });
    }

    get [BaseApplicationGenerator.WRITING]() {
        return this.asWritingTaskGroup({
            async writingTemplateTask({ application }) {
                await this.writeFiles({
                    sections: serverFiles,
                    context: application,
                });
            },
        });
    }

    get [BaseApplicationGenerator.WRITING_ENTITIES]() {
        return this.asWritingTaskGroup({
            async writeQuarkusServerFiles({ application, entities }) {
                for (const entity of entities.filter(entity => !entity.skipServer && !entity.builtIn)) {
                    this.writeFiles({
                        sections: entityQuarkusFiles,
                        context: { ...application, ...entity },
                    });
                }
            },
        });
    }

    get [BaseApplicationGenerator.POST_WRITING]() {
        return this.asPostWritingTaskGroup({
            updatePackageJsonScripts({ application }) {
                const { nodePackageManager, skipClient } = application;
                this.packageJson.merge({
                    scripts: {
                        'ci:backend:test': 'npm run backend:info && npm run backend:doc:test && npm run backend:unit:test',
                    },
                });
                if (application.buildToolGradle) {
                    this.packageJson.merge({
                        scripts: {
                            // The tests run in JVMs of their own, which the system properties of Gradle do not reach
                            'backend:unit:test': `./gradlew test integrationTest${skipClient ? '' : ' -x webapp -x webapp_test'}`,
                            'ci:native:prod':
                                './gradlew build -Dquarkus.native.enabled=true -Dquarkus.package.jar.enabled=false -x webapp -x test',
                            'ci:e2e:dev': 'concurrently -k -s first "./gradlew" "npm run e2e:headless"',
                            'ci:e2e:server:start':
                                'java -Dquarkus.profile=$npm_package_config_default_environment,secret-samples -jar build/quarkus-app/quarkus-run.$npm_package_config_packaging',
                            'java:jar': './gradlew build -x test -x integrationTest',
                            // The production build with the sample secrets, never a deployment
                            'try-it':
                                './gradlew -Pprod clean build -x test -x integrationTest && java -Dquarkus.profile=prod,secret-samples -jar build/quarkus-app/quarkus-run.jar',
                        },
                    });
                } else {
                    const excludeWebapp = skipClient ? '' : ` -Dskip.installnode${nodePackageManager} -Dskip.${nodePackageManager}`;
                    this.packageJson.merge({
                        scripts: {
                            // The development mode, listening for a debugger on the port 8000 of every interface
                            'backend:debug': './mvnw -Ddebug=8000 -DdebugHost=0.0.0.0',
                            // The logs of the tests off, as the JHipster reference application does
                            'backend:unit:test': `./mvnw -ntp${excludeWebapp} verify --batch-mode -Dquarkus.log.level=OFF`,
                            'ci:native:prod': './mvnw verify -Pnative,-webapp',
                            'ci:e2e:dev': 'concurrently -k -s first "./mvnw" "npm run e2e:headless"',
                            'ci:e2e:server:start':
                                'java -Dquarkus.profile=$npm_package_config_default_environment,secret-samples -jar target/quarkus-app/quarkus-run.$npm_package_config_packaging',
                            // The production build with the sample secrets, never a deployment
                            'try-it':
                                './mvnw -ntp -Pprod clean verify -DskipTests && java -Dquarkus.profile=prod,secret-samples -jar target/quarkus-app/quarkus-run.jar',
                        },
                    });
                }
            },
        });
    }

    get [BaseApplicationGenerator.POST_WRITING_ENTITIES]() {
        return this.asPostWritingEntitiesTaskGroup({
            async postWritingEntitiesTemplateTask({ application, entities }) {
                const testUtil = content =>
                    content
                        .replaceAll(`${application.packageName}.test.util.TestUtil`, `${application.packageName}.TestUtil`)
                        .replaceAll(`${application.packageName}.web.rest.TestUtil`, `${application.packageName}.TestUtil`);
                for (const entity of entities.filter(entity => !entity.builtIn && !entity.skipServer)) {
                    const testFolder = `${application.srcTestJava}${entity.entityAbsoluteFolder}`;
                    if (entity.dtoMapstruct) {
                        this.editFile(`${testFolder}service/dto/${entity.dtoClass}Test.java`, testUtil);
                        // A mapper is a bean of CDI; a user, related to the entity or to a related entity, is read from its DTO by the
                        // mapper of the users
                        const userRelationship = application.generateBuiltInUserEntity;
                        this.editFile(
                            `${application.srcMainJava}${entity.entityAbsoluteFolder}service/mapper/${entity.entityClass}Mapper.java`,
                            content =>
                                content.replace(
                                    'componentModel = "spring"',
                                    `componentModel = MappingConstants.ComponentModel.JAKARTA${userRelationship ? ', uses = UserMapper.class' : ''}`,
                                ),
                            content =>
                                !userRelationship || entity.entityAbsolutePackage === application.packageName
                                    ? content
                                    : content.replace(
                                          '\nimport org.mapstruct.*;',
                                          `\nimport ${application.packageName}.service.mapper.UserMapper;\nimport org.mapstruct.*;`,
                                      ),
                        );
                    }
                    if (entity.dtoMapstruct && application.generateBuiltInUserEntity) {
                        // Created without CDI in its test, the mapper is given the mapper of the users it uses
                        this.editFile(`${testFolder}service/mapper/${entity.entityClass}MapperTest.java`, content =>
                            content
                                .replace(
                                    `new ${entity.entityClass}MapperImpl()`,
                                    `TestUtil.withUserMapper(new ${entity.entityClass}MapperImpl())`,
                                )
                                .replace('\nimport org.junit', `\nimport ${application.packageName}.TestUtil;\nimport org.junit`),
                        );
                    }
                    this.editFile(`${testFolder}domain/${entity.persistClass}Test.java`, testUtil);
                }
            },
        });
    }

    get [BaseApplicationGenerator.END]() {
        return this.asEndTaskGroup({
            end() {
                this.log.ok('Quarkus application generated successfully.');

                let executable = 'mvnw';
                if (this.jhipsterConfigWithDefaults.buildTool === 'gradle') {
                    executable = 'gradlew';
                }
                let logMsgComment = '';
                if (os.platform() === 'win32') {
                    logMsgComment = ` (${chalk.yellow.bold(executable)} if using Windows Command Prompt)`;
                }
                this.log(chalk.green(`  Run your Quarkus application:\n  ${chalk.yellow.bold(`./${executable}`)}${logMsgComment}`));
            },
        });
    }
}

/**
 * A key of 50 random bytes in hex, or, given a seed (the creation timestamp of a project generated with reproducible
 * secrets), derived from it as JHipster derives its own secrets: HKDF-SHA512 of the seed, then HMAC-SHA512 in counter
 * mode.
 */
function createCsrfKey(seed) {
    if (!seed) {
        return randomBytes(50).toString('hex');
    }
    const key = Buffer.from(hkdfSync('sha512', String(seed), 'jhipster', 'csrfKey', 64));
    const block = Buffer.alloc(4);
    return createHmac('sha512', key).update(block).digest().subarray(0, 50).toString('hex');
}
