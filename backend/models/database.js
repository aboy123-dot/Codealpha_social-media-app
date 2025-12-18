// In-memory database simulation
const database = {
    users: [
        {
            id: 1,
            username: 'john_doe',
            email: 'john@example.com',
            password: '$2a$10$lElJn.md9zBW/sbtPwgsyOjUjlaerqz5kwUGm4IRmtdiUEnQBA7Ja', // In real app, use bcrypt
            name: 'John Doe',
            bio: 'Web developer and tech enthusiast',
            profileImage: 'https://ui-avatars.com/api/?name=John+Doe&background=2563eb&color=fff',
            coverImage: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&h=400&fit=crop',
            followers: [2, 3],
            following: [2, 3, 4],
            createdAt: '2024-01-15T10:30:00Z'
        },
        {
            id: 2,
            username: 'jane_smith',
            email: 'jane@example.com',
            password: '$2a$10$examplehashedpassword',
            name: 'Jane Smith',
            bio: 'Digital marketer and content creator',
            profileImage: 'https://ui-avatars.com/api/?name=Jane+Smith&background=7c3aed&color=fff',
            coverImage: 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?w=1200&h=400&fit=crop',
            followers: [1, 3],
            following: [1],
            createdAt: '2024-01-20T14:45:00Z'
        }
    ],
    
    posts: [
        {
            id: 1,
            userId: 1,
            content: 'Just launched my new portfolio website! Check it out and let me know what you think. #webdev #portfolio',
            image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&h=400&fit=crop',
            likes: [2, 3],
            comments: [1, 2],
            shares: 5,
            createdAt: '2024-02-01T10:00:00Z',
            updatedAt: '2024-02-01T10:00:00Z'
        }
    ],
    
    comments: [
        {
            id: 1,
            postId: 1,
            userId: 2,
            content: 'Looks amazing! Love the clean design.',
            likes: [1],
            createdAt: '2024-02-01T11:30:00Z'
        }
    ],
    
    notifications: [
        {
            id: 1,
            userId: 1,
            type: 'like',
            fromUserId: 2,
            postId: 1,
            content: 'Jane Smith liked your post',
            read: false,
            createdAt: '2024-02-01T10:05:00Z'
        }
    ]
};

// Helper functions
let currentId = {
    users: 2,
    posts: 1,
    comments: 1,
    notifications: 1
};

const generateId = (type) => {
    currentId[type]++;
    return currentId[type];
};

// Export database and helper functions
module.exports = {
    db: database,
    generateId,
    
    // User methods
    findUserByUsername: (username) => {
        return database.users.find(user => user.username === username);
    },
    
    findUserByEmail: (email) => {
        return database.users.find(user => user.email === email);
    },
    
    findUserById: (id) => {
        return database.users.find(user => user.id === id);
    },
    
    createUser: (userData) => {
        const newUser = {
            id: generateId('users'),
            ...userData,
            followers: [],
            following: [],
            createdAt: new Date().toISOString()
        };
        database.users.push(newUser);
        return newUser;
    },
    
    // Post methods
    findPostById: (id) => {
        return database.posts.find(post => post.id === id);
    },
    
    getUserPosts: (userId) => {
        return database.posts.filter(post => post.userId === userId);
    },
    
    getAllPosts: () => {
        return database.posts.sort((a, b) => 
            new Date(b.createdAt) - new Date(a.createdAt)
        );
    },
    
    createPost: (postData) => {
        const newPost = {
            id: generateId('posts'),
            likes: [],
            comments: [],
            shares: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            ...postData
        };
        database.posts.unshift(newPost);
        return newPost;
    },
    
    // Comment methods
    findCommentById: (id) => {
        return database.comments.find(comment => comment.id === id);
    },
    
    getPostComments: (postId) => {
        return database.comments.filter(comment => comment.postId === postId);
    },
    
    createComment: (commentData) => {
        const newComment = {
            id: generateId('comments'),
            likes: [],
            createdAt: new Date().toISOString(),
            ...commentData
        };
        database.comments.push(newComment);
        return newComment;
    },
    
    // Notification methods
    getUserNotifications: (userId) => {
        return database.notifications
            .filter(notification => notification.userId === userId)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },
    
    createNotification: (notificationData) => {
        const newNotification = {
            id: generateId('notifications'),
            read: false,
            createdAt: new Date().toISOString(),
            ...notificationData
        };
        database.notifications.push(newNotification);
        return newNotification;
    }
};