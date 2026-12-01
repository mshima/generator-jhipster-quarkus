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
 * The JWT authentication of a Quarkus application: the tokens, HS512 with the secret of the application, signed by the
 * token provider and verified with the key derived from the same secret, and the authentication endpoint.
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
                            condition: ctx => ctx.authenticationTypeJwt,
                            // HS512 with the secret jhipster.security.authentication.jwt.base64-secret: no key in the sources
                            templates: ['security/jwt/TokenProvider.java', 'security/jwt/SecretKeyCallerPrincipalFactory.java'],
                        }),
                        javaMainPackageTemplatesBlock({
                            condition: ctx => ctx.authenticationTypeJwt && ctx.generateAuthenticationApi,
                            templates: ['web/rest/UserJWTController.java'],
                        }),
                        javaTestPackageTemplatesBlock({
                            condition: ctx => ctx.authenticationTypeJwt && !ctx.generateUserManagement,
                            templates: ['TestTokenProvider.java'],
                        }),
                        javaTestPackageTemplatesBlock({
                            condition: ctx => ctx.authenticationTypeJwt && ctx.generateUserManagement,
                            templates: ['web/rest/UserJWTControllerTest.java'],
                        }),
                    ],
                    context: application,
                });
            },
        });
    }
}
