const express = require('express');
const router = express.Router();
const { 
    db, 
    generateId, 
    findUserById, 
    getAllPosts, 
    getUserPosts, 
    findPostById, 
    createPost,
    createNotification
} = require('../models/database');
const { verifyToken } = require('../middleware/auth');

// Get all posts
router.get('/', verifyToken, (req, res) => {
    try {
        const posts = getAllPosts();
        const postsWithUser = posts.map(post => {
            const user = findUserById(post.userId);
            if (!user) {
                return {
                    ...post,
                    user: {
                        id: post.userId,
                        username: 'unknown',
                        name: 'Deleted User',
                        profileImage: 'https://ui-avatars.com/api/?name=User&background=gray&color=fff'
                    }
                };
            }
            return {
                ...post,
                user: {
                    id: user.id,
                    username: user.username,
                    name: user.name,
                    profileImage: user.profileImage
                }
            };
        });
        
        res.json({
            success: true,
            posts: postsWithUser,
            total: posts.length
        });
        
    } catch (error) {
        console.error('Get posts error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching posts'
        });
    }
});

// Get user's posts
router.get('/user/:userId', verifyToken, (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const user = findUserById(userId);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        const posts = getUserPosts(userId);
        const postsWithUser = posts.map(post => ({
            ...post,
            user: {
                id: user.id,
                username: user.username,
                name: user.name,
                profileImage: user.profileImage
            }
        }));
        
        res.json({
            success: true,
            posts: postsWithUser,
            total: posts.length
        });
        
    } catch (error) {
        console.error('Get user posts error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching user posts'
        });
    }
});

// Get single post
router.get('/:postId', verifyToken, (req, res) => {
    try {
        const postId = parseInt(req.params.postId);
        const post = findPostById(postId);
        
        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }
        
        const user = findUserById(post.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Post author not found'
            });
        }
        
        const postWithUser = {
            ...post,
            user: {
                id: user.id,
                username: user.username,
                name: user.name,
                profileImage: user.profileImage
            }
        };
        
        res.json({
            success: true,
            post: postWithUser
        });
        
    } catch (error) {
        console.error('Get post error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching post'
        });
    }
});

// Create new post
router.post('/', verifyToken, (req, res) => {
    try {
        const { content, image } = req.body;
        const userId = req.user.userId;
        
        if (!content || content.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Post content is required'
            });
        }
        
        if (content.trim().length > 1000) {
            return res.status(400).json({
                success: false,
                message: 'Post content too long (max 1000 characters)'
            });
        }
        
        const user = findUserById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        const post = createPost({
            userId,
            content: content.trim(),
            image: image || null
        });
        
        const postWithUser = {
            ...post,
            user: {
                id: user.id,
                username: user.username,
                name: user.name,
                profileImage: user.profileImage
            }
        };
        
        res.status(201).json({
            success: true,
            message: 'Post created successfully',
            post: postWithUser
        });
        
    } catch (error) {
        console.error('Create post error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error creating post'
        });
    }
});

// Like/Unlike post
router.post('/:postId/like', verifyToken, (req, res) => {
    try {
        const postId = parseInt(req.params.postId);
        const userId = req.user.userId;
        
        const post = findPostById(postId);
        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }
        
        const user = findUserById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        const likeIndex = post.likes.indexOf(userId);
        let action = '';
        
        if (likeIndex === -1) {
            // Like the post
            post.likes.push(userId);
            action = 'liked';
            
            // Create notification for post owner (if not liking own post)
            if (post.userId !== userId) {
                createNotification({
                    userId: post.userId,
                    type: 'like',
                    fromUserId: userId,
                    postId: postId,
                    content: `${user.username} liked your post`
                });
            }
        } else {
            // Unlike the post
            post.likes.splice(likeIndex, 1);
            action = 'unliked';
        }
        
        post.updatedAt = new Date().toISOString();
        
        res.json({
            success: true,
            message: `Post ${action} successfully`,
            likes: post.likes.length,
            liked: action === 'liked'
        });
        
    } catch (error) {
        console.error('Like post error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating like'
        });
    }
});

// Delete post
router.delete('/:postId', verifyToken, (req, res) => {
    try {
        const postId = parseInt(req.params.postId);
        const userId = req.user.userId;
        
        const postIndex = db.posts.findIndex(post => post.id === postId);
        if (postIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }
        
        const post = db.posts[postIndex];
        
        // Check if user owns the post
        if (post.userId !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this post'
            });
        }
        
        // Remove post
        db.posts.splice(postIndex, 1);
        
        // Remove comments for this post
        db.comments = db.comments.filter(comment => comment.postId !== postId);
        
        // Remove notifications for this post
        db.notifications = db.notifications.filter(notification => 
            notification.postId !== postId
        );
        
        res.json({
            success: true,
            message: 'Post deleted successfully'
        });
        
    } catch (error) {
        console.error('Delete post error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error deleting post'
        });
    }
});

module.exports = router;