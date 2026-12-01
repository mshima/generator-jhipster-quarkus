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
            templates: ['application.properties'],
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
                'config/Constants.java',
                'config/JHipsterProperties.java',
                'config/JsonbConfiguration.java',
                'config/LocalDateProvider.java',
            ],
        }),
        javaTestPackageTemplatesBlock({
            templates: ['config/mock/JHipsterPropertiesMock.java', 'config/LocalDateProviderTest.java'],
        }),
    ],
    security: [
        javaMainPackageTemplatesBlock({
            templates: ['security/AuthoritiesConstants.java'],
        }),
    ],
    management: [
        javaMainPackageTemplatesBlock({
            condition: ctx => ctx.generateAuthenticationApi,
            templates: ['service/dto/ManagementInfoDTO.java', 'service/ManagementInfoService.java', 'web/rest/ManagementInfoResource.java'],
        }),
        javaTestPackageTemplatesBlock({
            condition: ctx => ctx.generateAuthenticationApi,
            templates: ['web/rest/ManagementInfoResourceTest.java'],
        }),
    ],
    serverJavaWebRestError: [
        javaMainPackageTemplatesBlock({
            templates: [
                'web/rest/errors/BadRequestAlertException.java',
                'web/rest/errors/ErrorConstants.java',
                'web/rest/errors/ConstraintViolationExceptionMapper.java',
                'web/rest/errors/FieldErrorVM.java',
            ],
        }),
    ],
    serverJavaWeb: [
        javaMainPackageTemplatesBlock({
            templates: [
                'web/rest/JHipsterMetricsEndpoint.java',
                'web/rest/JHipsterConfigurationEndpoint.java',
                'web/rest/vm/ConfigPropsVM.java',
                'web/rest/vm/EnvVM.java',
                'web/util/HeaderUtil.java',
                'web/util/ResponseUtil.java',
                'web/rest/JHipsterLoggersEndpoint.java',
                'web/rest/vm/LoggerVM.java',
            ],
        }),
        javaMainPackageTemplatesBlock({
            condition: generator => !generator.skipClient,
            templates: ['web/rest/SpaFilter.java'],
        }),
    ],
};
