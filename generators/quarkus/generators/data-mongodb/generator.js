/**
 * Copyright 2020-2026 the original author or authors from the JHipster project.
 *
 * This file is part of the JHipster project, see https://www.jhipster.tech/
 * for more information.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import BaseApplicationGenerator from 'generator-jhipster/generators/base-application';
import { javaMainPackageTemplatesBlock, javaMainResourceTemplatesBlock } from 'generator-jhipster/generators/java/support';

/**
 * The MongoDB database of a Quarkus application: the ids of its documents, the Mongock migrations of the users and
 * authorities, and the reflection configuration of the native image.
 */
export default class extends BaseApplicationGenerator {
    async beforeQueue() {
        await this.dependsOnJHipster('jhipster-quarkus:quarkus:bootstrap');
    }

    get [BaseApplicationGenerator.WRITING]() {
        return this.asWritingTaskGroup({
            async writeFiles({ application }) {
                await this.writeFiles({
                    blocks: [
                        javaMainPackageTemplatesBlock({
                            condition: ctx => ctx.databaseTypeMongodb,
                            templates: ['service/IdGenerator.java', 'service/StringIdGenerator.java'],
                        }),
                        javaMainPackageTemplatesBlock({
                            condition: ctx => ctx.databaseTypeMongodb && (ctx.generateUserManagement || ctx.authenticationTypeOauth2),
                            templates: [
                                'config/dbmigrations/InitialSetupMigration.java',
                                'config/dbmigrations/ChangeUnitsList.java',
                                'config/MongockConfiguration.java',
                            ],
                        }),
                        javaMainResourceTemplatesBlock({
                            condition: ctx => ctx.databaseTypeMongodb,
                            templates: ['reflect-config-mongo.json'],
                        }),
                    ],
                    context: application,
                });
            },
        });
    }
}
