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
import { javaMainPackageTemplatesBlock, javaTestPackageTemplatesBlock } from 'generator-jhipster/generators/java/support';

/**
 * The OAuth 2.0 / OIDC authentication of a Quarkus application: the account and logout endpoints, and the OIDC servers
 * of the tests.
 */
export default class extends BaseApplicationGenerator {
    async beforeQueue() {
        await this.dependsOnJHipster('jhipster-quarkus:quarkus:bootstrap');
    }

    get [BaseApplicationGenerator.CONFIGURING_EACH_ENTITY]() {
        return this.asConfiguringEachEntityTaskGroup({
            refuseRelationshipWithUser({ entityName, entityConfig }) {
                // The users are the ones of the provider: the application keeps no copy of them to relate an entity to
                const relationship = (entityConfig.relationships ?? []).find(
                    relationship => relationship.otherEntityName?.toLowerCase() === 'user',
                );
                if (relationship) {
                    throw new Error(
                        `The relationship ${relationship.relationshipName ?? relationship.otherEntityName} of the entity ${entityName} ` +
                            'is with User, which an application with OAuth 2.0 does not support, by design: its users are the ones ' +
                            'of the provider, and the application keeps no copy of them. Relate the entity to the login of a user ' +
                            '(a String field) instead.',
                    );
                }
            },
        });
    }

    get [BaseApplicationGenerator.WRITING]() {
        return this.asWritingTaskGroup({
            async writeFiles({ application }) {
                await this.writeFiles({
                    blocks: [
                        javaMainPackageTemplatesBlock({
                            condition: ctx => ctx.authenticationTypeOauth2 && ctx.generateAuthenticationApi,
                            templates: [
                                'web/rest/vm/UserVM.java',
                                'web/rest/AuthInfoResource.java',
                                'web/rest/LogoutResource.java',
                                'web/rest/UserOauth2Controller.java',
                            ],
                        }),
                        javaMainPackageTemplatesBlock({
                            condition: ctx => ctx.authenticationTypeOauth2,
                            templates: ['security/oauth2/ClaimsSecurityIdentityAugmentor.java'],
                        }),
                        javaTestPackageTemplatesBlock({
                            condition: ctx => ctx.authenticationTypeOauth2,
                            templates: ['infrastructure/MockOidcServerTestResource.java', 'security/oauth2/AccessTokenTest.java'],
                        }),
                        javaTestPackageTemplatesBlock({
                            // The login of the browser through the provider: the CSRF token of its changes
                            condition: ctx => ctx.authenticationTypeOauth2 && !ctx.applicationTypeMicroservice,
                            templates: ['security/oauth2/LoginCookieCsrfTest.java'],
                        }),
                        javaTestPackageTemplatesBlock({
                            condition: ctx => ctx.authenticationTypeOauth2 && ctx.generateAuthenticationApi,
                            templates: ['web/rest/AccountResourceTest_oauth2.java', 'web/rest/LogoutResourceTest.java'],
                        }),
                    ],
                    context: application,
                });
            },
        });
    }
}
