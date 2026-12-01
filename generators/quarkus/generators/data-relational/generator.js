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
import { ignoredRelationships, notPersistableRelationships, readOnlyRelationships } from '../../internal/entity.js';

/**
 * The persistence of an entity in a SQL database: the sections of its class (written by the domain of JHipster) with
 * the annotations of Jakarta Persistence, and its repository.
 */
const entityFiles = {
    domain: [
        javaMainPackageTemplatesBlock({
            templates: ['_entityPackage_/domain/_persistClass_.java.jhi.jakarta_persistence'],
        }),
        javaMainPackageTemplatesBlock({
            condition: data => data.enableHibernateCache,
            templates: ['_entityPackage_/domain/_persistClass_.java.jhi.hibernate_cache'],
        }),
    ],
    repository: [
        javaMainPackageTemplatesBlock({
            templates: ['_entityPackage_/repository/_entityClass_Repository.java'],
        }),
    ],
};

/**
 * The SQL database of a Quarkus application: Hibernate ORM with Panache, its naming strategies and second-level cache,
 * and the Liquibase changelogs.
 */
export default class extends BaseApplicationGenerator {
    async beforeQueue() {
        this.jhipsterTemplatesFolders.push(
            // The sections of the class of an entity with the annotations of Jakarta Persistence and of the Hibernate cache
            this.fetchFromInstalledJHipster('spring-boot/generators/data-relational/templates'),
        );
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
                                'repository/EntityQueries.java',
                                'web/util/EntityFilter.java',
                            ],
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
            relationshipsOfTheEntityClass({ application, entities }) {
                // A relationship not marked persistable, the side that does not own it, is ignored in a body
                for (const entity of entities.filter(entity => !entity.skipServer && !entity.builtIn)) {
                    const notPersistable = notPersistableRelationships(entity);
                    if (notPersistable.length === 0) continue;
                    // The side of a one-to-one that does not own it is left out of the JSON, which could not load it
                    const ignored = notPersistable.filter(relationship => relationship.relationshipType === 'one-to-one');
                    const readOnly = notPersistable.filter(relationship => relationship.relationshipType !== 'one-to-one');
                    const file = `${application.srcMainJava}${entity.entityAbsoluteFolder}domain/${entity.persistClass}.java`;
                    this.editFile(file, content => ignoredRelationships(readOnlyRelationships(content, readOnly, file), ignored, file));
                }
            },
            updateCacheConfiguration({ source, entities, application }) {
                if (!application.enableHibernateCache) return;
                for (const entity of entities.filter(entity => !entity.builtIn && !entity.skipServer)) {
                    const entityCache = entity.entityAbsoluteClass;
                    source.addEntryToCache({ entry: entityCache });
                    for (const relationship of entity.relationships.filter(rel => rel.collection)) {
                        source.addEntryToCache({ entry: `${entityCache}.${relationship.relationshipFieldNamePlural}` });
                    }
                }
            },
        });
    }
}
