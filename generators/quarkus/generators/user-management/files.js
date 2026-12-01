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
import {
    javaMainPackageTemplatesBlock,
    javaMainResourceTemplatesBlock,
    javaTestPackageTemplatesBlock,
} from 'generator-jhipster/generators/java/support';

export const userManagementFiles = {
    userEntity: [
        javaMainPackageTemplatesBlock({
            condition: ctx => ctx.generateBuiltInUserEntity,
            templates: [
                'domain/User.java',
                'service/mapper/UserMapper.java',
                'service/dto/UserDTO.java',
                'service/UserService.java',
                'web/rest/UserResource.java',
            ],
        }),
        javaTestPackageTemplatesBlock({
            condition: ctx => ctx.generateBuiltInUserEntity,
            templates: ['domain/UserTest.java', 'web/rest/UserResourceTest.java', 'service/mapper/UserMapperTest.java'],
        }),
    ],
    authorityEntity: [
        javaMainPackageTemplatesBlock({
            condition: ctx => ctx.generateBuiltInAuthorityEntity,
            templates: ['domain/Authority.java', 'web/rest/AuthorityResource.java'],
        }),
        javaTestPackageTemplatesBlock({
            condition: ctx => ctx.generateBuiltInAuthorityEntity,
            templates: ['domain/AuthorityTest.java', 'web/rest/AuthorityResourceTest.java'],
        }),
    ],
    loginVM: [
        javaMainPackageTemplatesBlock({
            condition: ctx => ctx.authenticationTypeJwt && ctx.generateAuthenticationApi,
            templates: ['web/rest/vm/LoginVM.java'],
        }),
    ],
    accountResource: [
        javaMainPackageTemplatesBlock({
            condition: ctx => ctx.generateAuthenticationApi,
            templates: ['web/rest/AccountResource.java'],
        }),
    ],
    userManagement: [
        javaMainPackageTemplatesBlock({
            condition: ctx => ctx.generateUserManagement,
            templates: [
                'service/dto/PasswordChangeDTO.java',
                'service/AuthenticationService.java',
                'service/EmailAlreadyUsedException.java',
                'service/InvalidPasswordException.java',
                'service/MailService.java',
                'service/UsernameAlreadyUsedException.java',
                'security/BCryptPasswordHasher.java',
                'security/UsernameNotFoundException.java',
                'security/UserNotActivatedException.java',
                'security/RandomUtil.java',
                'web/rest/vm/KeyAndPasswordVM.java',
                'web/rest/vm/ManagedUserVM.java',
                'web/rest/errors/EmailAlreadyUsedException.java',
                'web/rest/errors/EmailNotFoundException.java',
                'web/rest/errors/LoginAlreadyUsedException.java',
                'web/rest/errors/InvalidPasswordWebException.java',
            ],
        }),
        javaTestPackageTemplatesBlock({
            condition: ctx => ctx.generateUserManagement,
            templates: ['service/MailServiceTest.java'],
        }),
        javaTestPackageTemplatesBlock({
            condition: ctx => ctx.authenticationTypeJwt && ctx.generateUserManagement,
            templates: [
                'web/rest/AccountResourceTest_jwt.java',
                'builder/UserBuilder.java',
                'infrastructure/EmailServerResource.java',
                'infrastructure/InjectMailServer.java',
                'utility/IntegrationTestBase.java',
                'web/rest/AccountResourceIT.java',
            ],
        }),
        javaMainResourceTemplatesBlock({
            condition: ctx => ctx.generateUserManagement,
            templates: [
                'templates/mail/activationEmail.html',
                'templates/mail/creationEmail.html',
                'templates/mail/passwordResetEmail.html',
            ],
        }),
    ],
};
