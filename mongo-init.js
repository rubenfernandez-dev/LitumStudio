// Inicialización de la base de datos MongoDB para LitumStudio
db = db.getSiblingDB('litumstudio');

// Crear usuario de aplicación
db.createUser({
  user: 'litumstudio_user',
  pwd: 'change_this_password', // Cambiar en producción
  roles: [
    {
      role: 'readWrite',
      db: 'litumstudio'
    }
  ]
});

// Crear colecciones con validación
db.createCollection('contacts', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['name', 'email', 'message'],
      properties: {
        name: {
          bsonType: 'string',
          description: 'Nombre es requerido y debe ser string'
        },
        email: {
          bsonType: 'string',
          pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
          description: 'Email válido es requerido'
        },
        message: {
          bsonType: 'string',
          description: 'Mensaje es requerido y debe ser string'
        }
      }
    }
  }
});

db.createCollection('projects', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['title', 'description', 'technologies'],
      properties: {
        title: {
          bsonType: 'string',
          description: 'Título es requerido'
        },
        description: {
          bsonType: 'string',
          description: 'Descripción es requerida'
        },
        technologies: {
          bsonType: 'array',
          description: 'Tecnologías deben ser un array'
        }
      }
    }
  }
});

// Crear índices para mejor rendimiento
db.contacts.createIndex({ email: 1 });
db.contacts.createIndex({ createdAt: -1 });
db.contacts.createIndex({ status: 1 });

db.projects.createIndex({ title: 1 });
db.projects.createIndex({ technologies: 1 });
db.projects.createIndex({ category: 1 });
db.projects.createIndex({ featured: 1 });
db.projects.createIndex({ createdAt: -1 });

print('Base de datos LitumStudio inicializada correctamente');