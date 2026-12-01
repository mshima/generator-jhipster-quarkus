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
import {
    javaMainPackageTemplatesBlock,
    javaTestPackageTemplatesBlock,
    javaTestResourceTemplatesBlock,
} from 'generator-jhipster/generators/java/support';

/**
 * The authentication by a session of the server: the login of a form opens a session the server keeps, whose
 * identifier, in a cookie, authenticates the next requests, each change checked against a CSRF token; asked for, the
 * login is remembered by a cookie of its own, kept in the database, which the account lists. The sessions are indexed
 * by login, to end them when the credentials or the authorities of a user change.
 */
export default class extends BaseApplicationGenerator {
    async beforeQueue() {
        await this.dependsOnJHipster('jhipster-quarkus:quarkus:bootstrap');
    }

    get [BaseApplicationGenerator.PREPARING]() {
        return this.asPreparingTaskGroup({
            checkUserManagement({ application }) {
                if (!application.generateUserManagement) {
                    // The login of the session authenticates the users of the database
                    throw new Error('The authentication type session needs the user management of the application.');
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
                            templates: [
                                'domain/PersistentToken.java',
                                'repository/PersistentTokenRepository.java',
                                'security/RememberMeService.java',
                                'security/SessionAuthenticationMechanism.java',
                                'security/SessionCookies.java',
                                'security/SessionIdentityProvider.java',
                                'security/UserSessions.java',
                                'web/rest/AccountSessionResource.java',
                                'web/rest/AuthenticationResource.java',
                            ],
                        }),
                        javaTestPackageTemplatesBlock({
                            templates: [
                                'CsrfTestCallback.java',
                                'SessionTestUtil.java',
                                'security/CsrfTest.java',
                                'security/RememberMeTest.java',
                                'security/UserSessionsTest.java',
                                'web/rest/AccountSessionResourceTest.java',
                                'web/rest/AuthenticationResourceTest.java',
                            ],
                        }),
                        javaTestResourceTemplatesBlock({
                            templates: ['META-INF/services/io.quarkus.test.junit.callback.QuarkusTestBeforeEachCallback'],
                        }),
                    ],
                    context: application,
                });
            },
        });
    }
}
