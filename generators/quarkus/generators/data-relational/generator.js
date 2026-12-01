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
import { createNeedleCallback } from 'generator-jhipster/generators/base-core/support';
import { javaMainPackageTemplatesBlock } from 'generator-jhipster/generators/java/support';

import { CACHE_EXPIRE_AFTER_WRITE, CACHE_MAXIMUM_SIZE } from '../../../constants.js';

/**
 * The SQL database of a Quarkus application: Hibernate ORM with Panache, its naming strategies and second-level cache,
 * and the Liquibase changelogs.
 */
export default class extends BaseApplicationGenerator {
    async beforeQueue() {
        await this.dependsOnJHipster('jhipster-quarkus:quarkus:bootstrap');
    }

    get [BaseApplicationGenerator.COMPOSING]() {
        return this.asComposingTaskGroup({
            async composeLiquibase() {
                const liquibaseGenerator = await this.composeWithJHipster('liquibase');
                liquibaseGenerator.injectLogs = false;
                liquibaseGenerator.injectBuildTool = false;
            },
        });
    }

    get [BaseApplicationGenerator.PREPARING]() {
        return this.asPreparingTaskGroup({
            addHibernateCacheNeedle({ source, application }) {
                source.addEntryToCache = ({ entry }) => {
                    this.editFile(
                        `${application.srcMainResources}application.properties`,
                        createNeedleCallback({
                            contentToAdd:
                                `quarkus.hibernate-orm.cache."${entry}".expiration.max-idle=${CACHE_EXPIRE_AFTER_WRITE}\n` +
                                `quarkus.hibernate-orm.cache."${entry}".memory.object-count=${CACHE_MAXIMUM_SIZE}`,
                            needle: 'quarkus-hibernate-cache-add-entry',
                        }),
                    );
                };
            },
        });
    }

    get [BaseApplicationGenerator.WRITING]() {
        return this.asWritingTaskGroup({
            async writeFiles({ application }) {
                await this.writeFiles({
                    blocks: [
                        javaMainPackageTemplatesBlock({
                            condition: ctx => ctx.databaseTypeSql,
                            templates: [
                                'config/hibernate/JHipsterCompatibleImplicitNamingStrategy.java',
                                'config/hibernate/JHipsterCompatiblePhysicalNamingStrategy.java',
                            ],
                        }),
                    ],
                    context: application,
                });
            },
        });
    }

    get [BaseApplicationGenerator.POST_WRITING]() {
        return this.asPostWritingTaskGroup({
            addMysqlSleep({ application }) {
                if (application.prodDatabaseTypeMysql) {
                    this.editFile(`${application.dockerServicesDir}mysql.yml`, content =>
                        content
                            .replace(/test: [^\n]*/, "test: ['CMD-SHELL', 'mysql -e \"SHOW DATABASES;\" && sleep 5']")
                            .replace('timeout: 5s', 'timeout: 10s'),
                    );
                }
            },
        });
    }

    get [BaseApplicationGenerator.POST_WRITING_ENTITIES]() {
        return this.asPostWritingEntitiesTaskGroup({
            updateCacheConfiguration({ source, entities, application }) {
                if (!application.enableHibernateCache) return;
                for (const entity of entities.filter(entity => !entity.builtIn && !entity.skipServer)) {
                    const entityCache = `${application.packageName}.domain.${entity.persistClass}`;
                    source.addEntryToCache({ entry: entityCache });
                    for (const relationship of entity.relationships.filter(rel => rel.collection)) {
                        source.addEntryToCache({ entry: `${entityCache}.${relationship.relationshipFieldNamePlural}` });
                    }
                }
            },
        });
    }
}
