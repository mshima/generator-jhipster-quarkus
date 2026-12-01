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
import { mutateData } from 'generator-jhipster/utils';

/** The class of the values of a field type in Java, as a class literal. */
const JAVA_CLASSES = {
    String: 'String.class',
    Integer: 'Integer.class',
    Long: 'Long.class',
    Float: 'Float.class',
    Double: 'Double.class',
    Boolean: 'Boolean.class',
    BigDecimal: 'java.math.BigDecimal.class',
    UUID: 'java.util.UUID.class',
    LocalDate: 'java.time.LocalDate.class',
    Instant: 'java.time.Instant.class',
    ZonedDateTime: 'java.time.ZonedDateTime.class',
    Duration: 'java.time.Duration.class',
    LocalTime: 'java.time.LocalTime.class',
};

/** The authorities of a comma separated authority of the JDL, like `ROLE_ADMIN,ROLE_MANAGER`. */
const authoritiesOf = authority =>
    String(authority ?? '')
        .split(',')
        .map(name => name.trim())
        .filter(Boolean);

/** A field of the bytes of a blob, which is neither sorted nor filtered (a TextBlob is a text). */
const isBinary = field => ['byte[]', 'ByteBuffer'].includes(field.fieldType) && field.fieldTypeBlobContent !== 'text';

/** A field a list is sorted by. */
const isSortable = field => !field.transient && !field.collection && !field.notSortable && !isBinary(field);

/** The class of an entity, by its absolute name. */
const absoluteClass = (application, entity) => entity.entityAbsoluteClass ?? `${application.packageName}.domain.${entity.persistClass}`;

/**
 * Prepares what the templates of an entity of a Quarkus application are written with.
 *
 * - its authorities (`@EntityAuthority`, `@EntityReadAuthority`): the writes ask one of the first, the reads one of
 *   both;
 * - the properties a page of its list is sorted by: its own columns, and the columns of an entity it is related to by
 *   a to-one relationship, one level (with MongoDB, only the id of a related document, which is kept by its id);
 * - the properties its list is filtered by (`filter`);
 * - the relationships it writes (marked persistable: the side that owns it), loaded with it, and checked to exist
 *   before it is saved.
 */
export const prepareQuarkusEntity = ({ application, entity }) => {
    const { databaseTypeSql, databaseTypeMongodb } = application;
    const writeAuthorities = authoritiesOf(entity.entityAuthority);
    const readAuthorities = [...new Set([...writeAuthorities, ...authoritiesOf(entity.entityReadAuthority)])];

    const toOne = entity.relationships.filter(relationship => !relationship.collection && !relationship.otherEntity.embedded);
    const sortableProperties = [
        ...entity.fields.filter(isSortable).map(field => field.propertyName),
        ...toOne
            .filter(relationship => !relationship.notSortable)
            .flatMap(relationship =>
                databaseTypeMongodb
                    ? [`${relationship.propertyName}.${relationship.otherEntity.primaryKey.name}`]
                    : relationship.otherEntity.fields.filter(isSortable).map(field => `${relationship.propertyName}.${field.propertyName}`),
            ),
    ];

    const persistable = entity.relationships.filter(
        relationship => relationship.persistableRelationship && !relationship.otherEntity.embedded && relationship.otherEntity.primaryKey,
    );
    const relationships = persistable.map(relationship => {
        const { otherEntity } = relationship;
        const otherPrimaryKey = otherEntity.primaryKey;
        const builtIn = Boolean(otherEntity.builtIn);
        return {
            propertyName: relationship.propertyName,
            collection: relationship.collection,
            getter: relationship.propertySupplierName,
            setter: relationship.propertyConsumerName,
            // The id of a record comes from the relationship (@MapsId): a record without it cannot be saved
            required: Boolean(relationship.id),
            builtIn,
            otherClass: otherEntity.persistClass,
            otherInstance: otherEntity.entityInstance,
            otherPackage: otherEntity.entityAbsolutePackage ?? application.packageName,
            otherEntityName: otherEntity.entityInstance,
            otherIdName: otherPrimaryKey.name,
            otherIdType: otherPrimaryKey.type,
            otherIdGetter: `${otherPrimaryKey.propertySupplierName ?? `get${otherPrimaryKey.nameCapitalized}`}()`,
            otherIdSetter: otherPrimaryKey.propertyConsumerName ?? `set${otherPrimaryKey.nameCapitalized}`,
        };
    });
    const relatedClassImports = [
        ...new Set(
            persistable
                .map(relationship => absoluteClass(application, relationship.otherEntity))
                .filter(imported => imported !== absoluteClass(application, entity)),
        ),
    ];

    const filteredProperties = !(databaseTypeSql && entity.jpaMetamodelFiltering)
        ? []
        : [
              ...entity.fields
                  .filter(field => !isBinary(field) && !field.transient && !field.contentTypeOf && field.fieldTypeBlobContent !== 'text')
                  .map(field => {
                      const type = field.fieldIsEnum
                          ? `${entity.entityAbsolutePackage ?? application.packageName}.domain.enumeration.${field.fieldType}.class`
                          : JAVA_CLASSES[field.fieldType];
                      return type ? `EntityFilter.Property.field("${field.propertyName}", ${type})` : undefined;
                  })
                  .filter(Boolean),
              ...entity.relationships
                  .filter(relationship => !relationship.otherEntity.embedded && relationship.otherEntity.primaryKey)
                  .map(relationship => {
                      const otherPrimaryKey = relationship.otherEntity.primaryKey;
                      const type = JAVA_CLASSES[otherPrimaryKey.type];
                      return type
                          ? `EntityFilter.Property.relationship("${relationship.relationshipName}Id", "${relationship.propertyName}", "${otherPrimaryKey.name}", ${type})`
                          : undefined;
                  })
                  .filter(Boolean),
          ];

    mutateData(entity, {
        quarkusViaService: entity.service === 'serviceClass' || entity.service === 'serviceImpl',
        quarkusWriteAuthorities: writeAuthorities,
        quarkusReadAuthorities: readAuthorities,
        quarkusSortableProperties: [...new Set(sortableProperties)],
        quarkusFilteredProperties: filteredProperties,
        quarkusRelationships: relationships,
        quarkusRelatedClassImports: relatedClassImports,
        quarkusFetchToOne: databaseTypeSql ? persistable.filter(relationship => !relationship.collection).map(r => r.propertyName) : [],
        quarkusFetchAll: databaseTypeSql ? persistable.map(relationship => relationship.propertyName) : [],
        // The list of an entity with a collection it writes loads it, unless the request asks eagerload=false
        quarkusEagerload: Boolean(databaseTypeSql) && persistable.some(relationship => relationship.collection),
        primaryKeyType: entity.primaryKey.type,
    });
};

/**
 * The relationships of an entity a body does not write: the ones not marked persistable (the side that does not own a
 * relationship), ignored in a body.
 */
export const notPersistableRelationships = entity =>
    entity.relationships.filter(relationship => !relationship.persistableRelationship && !relationship.otherEntity?.embedded);

/**
 * Makes each relationship read only for Jackson in the class of an entity, as rendered: read from a body no more,
 * still written in an answer. Throws when the declaration is not found.
 */
export const readOnlyRelationships = (content, relationships, file, extraAnnotations = []) => {
    for (const { propertyName } of relationships) {
        const pattern = new RegExp(`\\n([ \\t]*)(private\\s+(?:Set<\\w+>|\\w+)\\s+${propertyName}\\s*[;=])`);
        if (!pattern.test(content)) {
            throw new Error(`The declaration of ${propertyName} was not found in ${file}`);
        }
        const annotations = ['@JsonProperty(access = JsonProperty.Access.READ_ONLY)', ...extraAnnotations];
        content = content.replace(pattern, `\n${annotations.map(annotation => `$1${annotation}\n`).join('')}$1$2`);
    }
    if (relationships.length > 0 && !content.includes('import com.fasterxml.jackson.annotation.JsonProperty;')) {
        content = content.replace(/\nimport /, '\nimport com.fasterxml.jackson.annotation.JsonProperty;\nimport ');
    }
    return content;
};

/**
 * Leaves each relationship out of the JSON of an entity, as rendered: neither read from a body nor written in an
 * answer. The side of a one-to-one relationship that does not own it is loaded lazily by the enhancement of its class,
 * which no answer could write after its transaction; the contract lets an answer leave out a relationship it does not
 * write. Throws when the declaration is not found.
 */
export const ignoredRelationships = (content, relationships, file) => {
    for (const { propertyName } of relationships) {
        const pattern = new RegExp(`\\n([ \\t]*)(private\\s+\\w+\\s+${propertyName}\\s*[;=])`);
        if (!pattern.test(content)) {
            throw new Error(`The declaration of ${propertyName} was not found in ${file}`);
        }
        content = content.replace(pattern, '\n$1@JsonIgnore\n$1$2');
    }
    if (relationships.length > 0 && !content.includes('import com.fasterxml.jackson.annotation.JsonIgnore;')) {
        content = content.replace(/\nimport /, '\nimport com.fasterxml.jackson.annotation.JsonIgnore;\nimport ');
    }
    return content;
};
