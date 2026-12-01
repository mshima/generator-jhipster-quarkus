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
import { TEMPLATES_MAIN_RESOURCES_DIR } from 'generator-jhipster';
import {
    javaMainPackageTemplatesBlock,
    javaMainResourceTemplatesBlock,
    javaTestPackageTemplatesBlock,
} from 'generator-jhipster/generators/java/support';

export const serverFiles = {
    serverBuild: [
        {
            templates: ['README.md.jhi.quarkus'],
        },
        {
            condition: generator => generator.buildToolGradle,
            templates: [
                'settings.gradle',
                'gradle.properties',
                'gradle/quarkus.gradle',
                'gradle/docker.gradle',
                'gradle/profile_dev.gradle',
                'gradle/profile_prod.gradle',
            ],
        },
    ],
    serverResource: [
        {
            path: TEMPLATES_MAIN_RESOURCES_DIR,
            transform: false,
            templates: ['default_banner.txt'],
        },
        javaMainResourceTemplatesBlock({
            templates: ['application.properties', 'application-secret-samples.properties'],
        }),
    ],
    serverTestSupport: [
        javaTestPackageTemplatesBlock({
            templates: ['ArchTest.java', 'TestUtil.java'],
        }),
    ],
    serverJavaConfig: [
        javaMainPackageTemplatesBlock({
            templates: [
                '_mainClass_.java',
                'config/Constants.java',
                'config/JHipsterProperties.java',
                'config/JacksonConfiguration.java',
                'config/LocalDateProvider.java',
                'config/CorsFilter.java',
                'config/ProxyConfigurationCheck.java',
            ],
        }),
        javaTestPackageTemplatesBlock({
            templates: [
                'config/LocalDateProviderTest.java',
                'config/CorsTest.java',
                'config/CorsWithoutOriginsTest.java',
                'config/SecretSamplesTest.java',
            ],
        }),
    ],
    security: [
        javaMainPackageTemplatesBlock({
            templates: [
                'security/AuthoritiesConstants.java',
                'security/ProblemAuthenticationChallenge.java',
                'security/RequestFirewall.java',
                'security/SecurityHeaders.java',
            ],
        }),
        javaMainPackageTemplatesBlock({
            // A resource server: the bearer tokens; the session has none
            condition: ctx => !ctx.authenticationTypeSession,
            templates: ['security/BearerChallenge.java', 'security/ProtectedResourceMetadataFilter.java'],
        }),
        javaMainPackageTemplatesBlock({
            // The login by a cookie, the session or the provider's in a monolith: the CSRF token of its changes
            condition: ctx => ctx.authenticationTypeSession || (ctx.authenticationTypeOauth2 && !ctx.applicationTypeMicroservice),
            templates: ['security/CsrfFilter.java'],
        }),
        javaTestPackageTemplatesBlock({
            templates: ['security/PathSecurityRuleTest.java', 'security/SecurityHeadersTest.java'],
        }),
    ],
    management: [
        javaMainPackageTemplatesBlock({
            templates: [
                'service/dto/ManagementInfoDTO.java',
                'service/ManagementInfoService.java',
                'web/rest/ManagementInfoResource.java',
                'web/rest/ManagementHealthResource.java',
            ],
        }),
        javaTestPackageTemplatesBlock({
            templates: ['web/rest/ManagementEndpointSensitivityTest.java'],
        }),
        // The endpoints of the admin screens of the client
        javaMainPackageTemplatesBlock({
            condition: ctx => ctx.withAdminUi,
            templates: [
                'web/rest/JHipsterMetricsEndpoint.java',
                'web/rest/JHipsterConfigurationEndpoint.java',
                'web/rest/JHipsterLoggersEndpoint.java',
                'web/rest/vm/ConfigPropsVM.java',
                'web/rest/vm/EnvVM.java',
                'web/rest/vm/LoggerVM.java',
            ],
        }),
    ],
    serverJavaWebRestError: [
        javaMainPackageTemplatesBlock({
            templates: [
                'web/rest/errors/BadRequestAlertException.java',
                'web/rest/errors/ErrorConstants.java',
                'web/rest/errors/ExceptionTranslator.java',
                'web/rest/errors/FieldErrorVM.java',
                'web/rest/errors/HttpErrorHandlers.java',
                'web/rest/errors/Problem.java',
                'web/rest/errors/ProblemException.java',
                // The errors of the requests and of the entities, which the translator answers in any application
                'web/rest/errors/InvalidCriteriaException.java',
                'web/rest/errors/InvalidParameterException.java',
                'repository/RelatedEntityNotFoundException.java',
                'web/rest/errors/UnreadableBodyException.java',
            ],
        }),
        javaTestPackageTemplatesBlock({
            templates: ['web/rest/errors/ExceptionTranslatorTest.java'],
        }),
    ],
    serverJavaWeb: [
        javaMainPackageTemplatesBlock({
            templates: [
                'web/util/HeaderUtil.java',
                'web/util/ResponseUtil.java',
                // The methods of each path, in the Allow header of OPTIONS and of a method a path does not have
                'web/rest/ResourceMethods.java',
                'web/rest/OptionsRequestFilter.java',
                // A body whose Content-Type is not a media type, on any route
                'web/rest/ContentTypeRequestFilter.java',
            ],
        }),
        // The pages, the sort, the ids and the patches of the entities
        javaMainPackageTemplatesBlock({
            condition: ctx => ctx.databaseTypeSql || ctx.databaseTypeMongodb,
            templates: [
                'domain/NotSortable.java',
                'service/PageRequest.java',
                'service/Paged.java',
                'web/rest/SortValidator.java',
                'web/util/MergePatch.java',
                'web/util/PaginationUtil.java',
                'web/util/RequestIds.java',
            ],
        }),
        javaMainPackageTemplatesBlock({
            condition: generator => !generator.skipClient,
            templates: ['config/ClientForwardFilter.java'],
        }),
    ],
};
