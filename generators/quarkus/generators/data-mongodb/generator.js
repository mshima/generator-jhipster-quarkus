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

import { notPersistableRelationships, readOnlyRelationships } from '../../internal/entity.js';

/**
 * The persistence of an entity in MongoDB: the sections of its class (written by the domain of JHipster) with the
 * annotations of Panache MongoDB, and its repository.
 */
const entityFiles = {
    domain: [
        javaMainPackageTemplatesBlock({
            templates: ['_entityPackage_/domain/_persistClass_.java.jhi.quarkus_mongodb'],
        }),
    ],
    repository: [
        javaMainPackageTemplatesBlock({
            condition: data => !data.embedded,
            templates: ['_entityPackage_/repository/_entityClass_Repository.java'],
        }),
    ],
};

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
                            templates: ['config/JavaTypesCodecProvider.java', 'service/IdGenerator.java', 'service/StringIdGenerator.java'],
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

    get [BaseApplicationGenerator.WRITING_ENTITIES]() {
        return this.asWritingEntitiesTaskGroup({
            async writeEntityFiles({ application, entities }) {
                for (const entity of entities.filter(entity => !entity.skipServer && !entity.builtIn)) {
                    await this.writeFiles({
                        sections: entityFiles,
                        context: { ...application, ...entity },
                    });
                }
            },
        });
    }

    get [BaseApplicationGenerator.POST_WRITING_ENTITIES]() {
        return this.asPostWritingEntitiesTaskGroup({
            relationshipsOfTheEntityClass({ application, entities }) {
                // A relationship not marked persistable, the side that does not own it, is neither read from a body nor
                // kept in the document
                for (const entity of entities.filter(entity => !entity.skipServer && !entity.builtIn)) {
                    const readOnly = notPersistableRelationships(entity);
                    if (readOnly.length === 0) continue;
                    const file = `${application.srcMainJava}${entity.entityAbsoluteFolder}domain/${entity.persistClass}.java`;
                    this.editFile(file, content =>
                        readOnlyRelationships(content, readOnly, file, ['@BsonIgnore']).replace(
                            /\nimport /,
                            '\nimport org.bson.codecs.pojo.annotations.BsonIgnore;\nimport ',
                        ),
                    );
                }
            },
        });
    }
}
